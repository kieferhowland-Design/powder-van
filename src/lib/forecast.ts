import type { DailySeries, Forecast, Place, Units } from "./types";

export const PAST_DAYS = 2;
export const FORECAST_DAYS = 7;
const API = "https://api.open-meteo.com/v1/forecast";

/** Forecasts are keyed by location, not by trip, so trips that share a resort share its data. */
export const placeKey = (p: Pick<Place, "lat" | "lon" | "elev">) => `${p.lat.toFixed(3)},${p.lon.toFixed(3)},${Math.round(p.elev)}`;

export class ForecastError extends Error {
  constructor(message: string, readonly kind: "network" | "limit" | "server") { super(message); }
}

export function forecastUrl(places: Place[]): string {
  const q = new URLSearchParams({
    latitude: places.map(p => p.lat).join(","),
    longitude: places.map(p => p.lon).join(","),
    elevation: places.map(p => Math.round(p.elev)).join(","),
    daily: "snowfall_sum,temperature_2m_max,temperature_2m_min,wind_speed_10m_max",
    past_days: String(PAST_DAYS),
    forecast_days: String(FORECAST_DAYS),
    timezone: "auto",
  });
  return `${API}?${q}`;
}

interface ApiDaily { time: string[]; snowfall_sum: (number | null)[]; temperature_2m_max: (number | null)[]; temperature_2m_min: (number | null)[]; wind_speed_10m_max: (number | null)[] }

/** Turns an Open-Meteo response (one object, or an array for several places) into a Forecast. */
export function parseForecast(json: unknown, places: Place[], now = Date.now()): Forecast {
  const list = (Array.isArray(json) ? json : [json]) as { daily?: ApiDaily }[];
  if (list.length !== places.length || list.some(x => !x?.daily?.time)) throw new ForecastError("Unexpected forecast response", "server");
  const num = (a: (number | null)[]) => a.map(v => (typeof v === "number" && isFinite(v) ? v : 0));
  const byKey: Record<string, DailySeries> = {};
  places.forEach((p, i) => {
    const d = list[i].daily!;
    byKey[placeKey(p)] = { snow: num(d.snowfall_sum), tmax: num(d.temperature_2m_max), tmin: num(d.temperature_2m_min), wind: num(d.wind_speed_10m_max) };
  });
  return { fetchedAt: now, days: list[0].daily!.time, byKey };
}

/** Fetches every place in one request (Open-Meteo allows many coordinates per call). */
export async function fetchForecast(places: Place[], signal?: AbortSignal): Promise<Forecast> {
  if (!places.length) return { fetchedAt: Date.now(), days: [], byKey: {} };
  let res: Response;
  try { res = await fetch(forecastUrl(places), { signal }); }
  catch { throw new ForecastError("No connection", "network"); }
  if (res.status === 429) throw new ForecastError("Forecast service is busy", "limit");
  if (!res.ok) throw new ForecastError(`Forecast service error ${res.status}`, "server");
  const json = await res.json();
  if (json && (json as { error?: boolean }).error) {
    const reason = String((json as { reason?: string }).reason || "");
    throw new ForecastError(reason || "Forecast service error", /limit/i.test(reason) ? "limit" : "server");
  }
  return parseForecast(json, places);
}

export interface SnowStats { past: number; next3: number; week: number; lo: number; hi: number; wind: number }

export function stats(s: DailySeries | undefined): SnowStats | null {
  if (!s || s.snow.length < PAST_DAYS + 3) return null;
  const sum = (a: number, b: number) => s.snow.slice(a, b).reduce((x, y) => x + y, 0);
  const t = PAST_DAYS;
  return {
    past: sum(0, t), next3: sum(t, t + 3), week: sum(t, t + FORECAST_DAYS),
    lo: Math.min(...s.tmin.slice(t, t + 3)), hi: Math.max(...s.tmax.slice(t, t + 3)), wind: Math.max(...s.wind.slice(t, t + 3)),
  };
}

export type Flag = "storm" | "refresh" | "dry";
/** 15 cm (6 in) in 3 days is a storm, 5 cm (2 in) a refresh. */
export const flagFor = (next3cm: number): Flag => (next3cm >= 15 ? "storm" : next3cm >= 5 ? "refresh" : "dry");
export const FLAG_LABEL: Record<Flag, string> = { storm: "Storm coming", refresh: "Refresh", dry: "Dry spell" };

export interface Ranked<T extends Place> { place: T; stats: SnowStats }
export function rank<T extends Place>(places: T[], fc: Forecast | null): Ranked<T>[] {
  if (!fc) return [];
  return places
    .map(place => ({ place, stats: stats(fc.byKey[placeKey(place)]) }))
    .filter((r): r is Ranked<T> => r.stats !== null)
    .sort((a, b) => b.stats.next3 - a.stats.next3 || b.stats.week - a.stats.week);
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
