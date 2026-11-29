import type { HourlySeries, Forecast, Place, Units } from "./types";

const API = "https://api.open-meteo.com/v1/forecast";
const HOUR = 3600_000;

/** Forecasts are keyed by location, not by trip, so trips that share a resort share its data. */
export const placeKey = (p: Pick<Place, "lat" | "lon" | "elev">) => `${p.lat.toFixed(3)},${p.lon.toFixed(3)},${Math.round(p.elev)}`;

export class ForecastError extends Error {
  constructor(message: string, readonly kind: "network" | "limit" | "server") { super(message); }
}

/* ---------- snow from precipitation ---------- */

/**
 * Snow-to-liquid ratio for the air temperature (°C) at the forecast elevation.
 * Open-Meteo converts precipitation to snow at a flat 7:1, which is right for wet coastal snow but
 * undercounts dry interior snow by 40–50%. These ratios follow common forecaster rules of thumb.
 */
export function snowRatio(tempC: number): number {
  if (tempC > -1.5) return 9;
  if (tempC > -4) return 12;
  if (tempC > -8) return 15;
  if (tempC > -15) return 18;
  return 15;
}

/**
 * Centimeters of new snow in one hour. The model decides how much of the precipitation fell as snow
 * (its own snowfall is precipitation × 0.7 cm/mm when it's all snow); we keep that rain/snow split and
 * apply a temperature-based ratio instead of the flat 7:1.
 */
export function hourlySnowCm(precipMm: number, modelSnowCm: number, tempC: number): number {
  if (!(precipMm > 0) || !(modelSnowCm > 0)) return 0;
  const frozen = Math.min(1, modelSnowCm / (precipMm * 0.7));
  return (precipMm * frozen * snowRatio(tempC)) / 10;
}

/* ---------- fetch + parse ---------- */

export interface FetchOpts { pastDays: number; forecastDays: number; wind: boolean }
export const TRIP_RANGE: FetchOpts = { pastDays: 2, forecastDays: 7, wind: true };
/** Lighter request for the North America scan: yesterday through the next 3 days. */
export const SCAN_RANGE: FetchOpts = { pastDays: 1, forecastDays: 4, wind: false };

export function forecastUrl(places: Place[], o: FetchOpts = TRIP_RANGE): string {
  const q = new URLSearchParams({
    latitude: places.map(p => p.lat).join(","),
    longitude: places.map(p => p.lon).join(","),
    elevation: places.map(p => Math.round(p.elev)).join(","),
    hourly: ["precipitation", "snowfall", "temperature_2m", ...(o.wind ? ["wind_speed_10m"] : [])].join(","),
    past_days: String(o.pastDays),
    forecast_days: String(o.forecastDays),
    timezone: "auto",
  });
  return `${API}?${q}`;
}

interface ApiLoc {
  utc_offset_seconds?: number;
  hourly?: { time: string[]; precipitation: (number | null)[]; snowfall: (number | null)[]; temperature_2m: (number | null)[]; wind_speed_10m?: (number | null)[] };
}

/** "2026-11-29T05:00" in a place's local time → epoch ms. */
const localToEpoch = (s: string, offsetSec: number) => Date.parse(`${s}:00Z`) - offsetSec * 1000;

export function parseForecast(json: unknown, places: Place[], now = Date.now()): Forecast {
  const list = (Array.isArray(json) ? json : [json]) as ApiLoc[];
  if (list.length !== places.length || list.some(x => !x?.hourly?.time?.length)) throw new ForecastError("Unexpected forecast response", "server");
  const n = (v: number | null | undefined) => (typeof v === "number" && isFinite(v) ? v : 0);
  const byKey: Record<string, HourlySeries> = {};
  places.forEach((p, i) => {
    const h = list[i].hourly!;
    const offset = list[i].utc_offset_seconds ?? 0;
    const temp = h.temperature_2m.map(n);
    byKey[placeKey(p)] = {
      start: localToEpoch(h.time[0], offset),
      offset,
      snow: h.time.map((_, k) => Math.round(hourlySnowCm(n(h.precipitation[k]), n(h.snowfall[k]), temp[k]) * 100) / 100),
      temp: temp.map(t => Math.round(t * 10) / 10),
      wind: h.wind_speed_10m ? h.wind_speed_10m.map(v => Math.round(n(v))) : undefined,
    };
  });
  return { fetchedAt: now, byKey };
}

export async function fetchForecast(places: Place[], o: FetchOpts = TRIP_RANGE, signal?: AbortSignal): Promise<Forecast> {
  if (!places.length) return { fetchedAt: Date.now(), byKey: {} };
  let res: Response;
  try { res = await fetch(forecastUrl(places, o), { signal }); }
  catch { throw new ForecastError("No connection", "network"); }
  if (res.status === 429) throw new ForecastError("Forecast service is busy", "limit");
  const json = await res.json().catch(() => null);
  if (json && (json as { error?: boolean }).error) {
    const reason = String((json as { reason?: string }).reason || "");
    throw new ForecastError(reason || "Forecast service error", /limit/i.test(reason) ? "limit" : "server");
  }
  if (!res.ok || !json) throw new ForecastError(`Forecast service error ${res.status}`, "server");
  return parseForecast(json, places);
}

/* ---------- stats ---------- */

export interface SnowStats {
  /** Snow in the 24 hours up to now: "last night". */
  last24: number;
  /** Snow in the next 72 hours from now. */
  next72: number;
  /** Snow in the next 7 days, or as far as the data goes. */
  week: number;
  lo: number; hi: number; wind: number | null;
}

/** Index of the hour that contains `now`. */
export const nowIndex = (s: HourlySeries, now = Date.now()) => Math.floor((now - s.start) / HOUR);

export function stats(s: HourlySeries | undefined, now = Date.now()): SnowStats | null {
  if (!s || !s.snow.length) return null;
  const i = nowIndex(s, now);
  if (i < 0 || i >= s.snow.length) return null;
  const sum = (a: number, b: number) => s.snow.slice(Math.max(0, a), Math.max(0, b)).reduce((x, y) => x + y, 0);
  const t = s.temp.slice(i + 1, i + 73);
  const w = s.wind?.slice(i + 1, i + 73);
  return {
    last24: sum(i - 23, i + 1),
    next72: sum(i + 1, i + 73),
    week: sum(i + 1, i + 1 + 7 * 24),
    lo: t.length ? Math.min(...t) : 0,
    hi: t.length ? Math.max(...t) : 0,
    wind: w?.length ? Math.max(...w) : null,
  };
}

export interface DayBar { date: string; snow: number; today: boolean; past: boolean }

/** Snow per local calendar day, for the bar chart. Partial days at either end (under 20 hours) are dropped. */
export function dailyBars(s: HourlySeries, now = Date.now()): DayBar[] {
  const todayKey = new Date(now + s.offset * 1000).toISOString().slice(0, 10);
  const days: (DayBar & { hours: number })[] = [];
  s.snow.forEach((cm, k) => {
    const date = new Date(s.start + k * HOUR + s.offset * 1000).toISOString().slice(0, 10);
    const last = days[days.length - 1];
    if (last && last.date === date) { last.snow += cm; last.hours++; }
    else days.push({ date, snow: cm, hours: 1, today: date === todayKey, past: date < todayKey });
  });
  return days.filter(d => d.hours >= 20).map(({ hours: _h, ...d }) => d);
}

export type Flag = "storm" | "refresh" | "dry";
/** 15 cm (6 in) in 3 days is a storm, 5 cm (2 in) a refresh. */
export const flagFor = (next72cm: number): Flag => (next72cm >= 15 ? "storm" : next72cm >= 5 ? "refresh" : "dry");
export const FLAG_LABEL: Record<Flag, string> = { storm: "Storm coming", refresh: "Refresh", dry: "Dry spell" };

export interface Ranked<T extends Place> { place: T; stats: SnowStats }

/** Best first: the next 72 hours, with fresh snow from the last 24 hours as the tie-breaker. */
export function rank<T extends Place>(places: T[], fc: Forecast | null, now = Date.now()): Ranked<T>[] {
  if (!fc) return [];
  return places
    .map(place => ({ place, stats: stats(fc.byKey[placeKey(place)], now) }))
    .filter((r): r is Ranked<T> => r.stats !== null)
    .sort((a, b) => b.stats.next72 - a.stats.next72 || b.stats.last24 - a.stats.last24);
}

/** Most fresh snow in the last 24 hours. */
export function freshest<T extends Place>(ranked: Ranked<T>[]): Ranked<T> | null {
  return ranked.reduce<Ranked<T> | null>((best, r) => (!best || r.stats.last24 > best.stats.last24 ? r : best), null);
}

/* ---------- units ---------- */
const trim = (v: number) => (v >= 10 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toString());
export const snow = (cm: number, u: Units) => trim(u === "imperial" ? cm / 2.54 : cm);
export const snowUnit = (u: Units) => (u === "imperial" ? "in" : "cm");
export const temp = (c: number, u: Units) => `${Math.round(u === "imperial" ? (c * 9) / 5 + 32 : c)}°`;
export const wind = (kmh: number, u: Units) => (u === "imperial" ? `${Math.round(kmh / 1.609)} mph` : `${Math.round(kmh)} km/h`);
export const elevation = (m: number, u: Units) => (u === "imperial" ? `${Math.round(m * 3.281).toLocaleString()} ft` : `${Math.round(m).toLocaleString()} m`);
/** Smallest amount worth labelling on a bar: half an inch, or 1 cm. */
export const labelThreshold = (u: Units) => (u === "imperial" ? 1.27 : 1);
