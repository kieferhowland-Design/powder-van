import { useEffect, useState } from "preact/hooks";
import { dailyBars, placeKey, snow, snowUnit, stats, temp, wind, type DayBar, type SnowStats } from "../lib/forecast";
import { cachedIntel, fetchIntel, safeHttps, type Intel } from "../lib/intel";
import { actions, type Scope } from "../lib/store";
import type { Forecast, HourlySeries, Place, Trip, Units } from "../lib/types";
import { ago, type ForecastStatus } from "../lib/useForecast";
import { Bars } from "./Bars";
import { Icon } from "./Icon";
import { SkyCard } from "./SkyCard";

type Sort = "next72" | "last24";
const SORT_LABEL: Record<Sort, string> = { next72: "Next 72 hrs", last24: "Last 24 hrs" };

interface Props {
  trip: Trip; units: Units; scope: Scope;
  fc: Forecast | null; status: ForecastStatus; reload: () => void;
  naPlaces: Place[]; naFc: Forecast | null; naStatus: ForecastStatus;
  openStop: (id: string) => void; goPlan: () => void; toast: (m: string) => void;
}

interface Row { place: Place; s: SnowStats; series: HourlySeries; bars: DayBar[] }

const weekday = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: "short" });

/** "Heaviest Tue and Sat", from the biggest snow days in the next three. */
function heaviest(bars: DayBar[], units: Units): string {
  const ahead = bars.filter(b => !b.past).slice(0, 3);
  const days = ahead.filter(b => b.snow >= (units === "imperial" ? 1.27 : 1)).sort((a, b) => b.snow - a.snow).slice(0, 2)
    .sort((a, b) => a.date.localeCompare(b.date)).map(b => (b.today ? "today" : weekday(b.date)));
  return days.length ? `Heaviest ${days.join(" and ")}` : "Little new snow";
}

export function PowderView({ trip, units, scope, fc, status, reload, naPlaces, naFc, naStatus, openStop, goPlan, toast }: Props) {
  const U = snowUnit(units);
  const [sort, setSort] = useState<Sort>("next72");
  const [open, setOpen] = useState<string | null>(null);
  const intel = useIntel();

  // One lookup for every number on this screen, so a place shows the same figures wherever it appears.
  const byKey: Record<string, HourlySeries> = { ...(naFc?.byKey ?? {}), ...(fc?.byKey ?? {}) };
  const stopNo = (p: Place) => trip.stops.findIndex(s => placeKey(s) === placeKey(p)) + 1;
  const watching = (p: Place) => trip.watch.some(w => placeKey(w) === placeKey(p));
  const toRows = (places: Place[]): Row[] => places
    .map(place => { const series = byKey[placeKey(place)]; const s = stats(series); return s && series ? { place, s, series, bars: dailyBars(series) } : null; })
    .filter((r): r is Row => r !== null)
    .sort((a, b) => sort === "next72" ? b.s.next72 - a.s.next72 || b.s.last24 - a.s.last24 : b.s.last24 - a.s.last24 || b.s.next72 - a.s.next72);
  const rows = toRows(scope === "na" ? naPlaces : trip.stops).slice(0, scope === "na" ? 10 : undefined);
  const watchRows = toRows(trip.watch);
  const hero = rows[0] ?? null;
  const rest = rows.slice(1);
  const loading = (scope === "na" ? naStatus : status).kind === "loading" && !rows.length;
  const fetchedAt = scope === "na" ? (naFc ?? fc)?.fetchedAt : fc?.fetchedAt;
  const bad = [status, naStatus].find(x => x.kind === "offline" || x.kind === "none");
  const max = Math.max(5, ...[...rows, ...watchRows].flatMap(r => r.bars.map(b => b.snow)));
  const metric = (r: Row) => (sort === "next72" ? r.s.next72 : r.s.last24);

  const add = (p: Place, as: "stop" | "watch") => {
    if (as === "stop") actions.addStop(trip.id, p); else actions.addWatch(trip.id, p);
    toast(as === "stop" ? `Added ${p.name} to your route` : `Watching ${p.name}`);
  };
  const subtitle = (r: Row) => {
    const parts = [r.place.region];
    const n = stopNo(r.place);
    if (n) parts.push(`Stop ${n}`);
    if (r.s.last24 >= 1.27) parts.push(`${snow(r.s.last24, units)} ${U} fresh`);
    else if (sort === "last24" && r.s.next72 >= 1.27) parts.push(`${snow(r.s.next72, units)} ${U} coming`);
    return parts.filter(Boolean).join(" · ");
  };

  const renderRow = (r: Row, watch = false) => {
    const k = placeKey(r.place);
    const isOpen = open === k;
    return (
      <li key={k} class={`row-item${isOpen ? " open" : ""}`}>
        <button class="row-top" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : k)}>
          <span class="row-text">
            <span class="row-name">{r.place.name}</span>
            <span class={`row-sub${watch ? " accent" : ""}`}>{watch ? `Watching · ${r.place.region}` : subtitle(r)}</span>
          </span>
          <span class="row-amt">{snow(metric(r), units)} {U}</span>
        </button>
        {isOpen ? (
          <div class="row-more">
            <Bars bars={r.bars} max={max} units={units} />
            <div class="facts">
              <span><small>72 hrs</small><b>{snow(r.s.next72, units)} {U}</b></span>
              <span><small>24 hrs</small><b>{snow(r.s.last24, units)} {U}</b></span>
              <span><small>Temp</small><b>{temp(r.s.lo, units)}/{temp(r.s.hi, units)}</b></span>
              {r.s.wind !== null ? <span><small>Wind</small><b>{wind(r.s.wind, units)}</b></span> : null}
            </div>
            <div class="row-acts">
              {stopNo(r.place) ? <button class="pill-btn dark" onClick={() => openStop(trip.stops[stopNo(r.place) - 1].id)}>Open stop</button>
                : watching(r.place) ? null
                : <><button class="pill-btn dark" onClick={() => add(r.place, "stop")}>Add to route</button><button class="pill-btn" onClick={() => add(r.place, "watch")}>Watch</button></>}
              <a class="textbtn" href={`https://www.google.com/search?q=${encodeURIComponent(`${r.place.name} snow report`)}`} target="_blank" rel="noopener">Resort report</a>
            </div>
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <div class="wrap powder">
      {hero ? (
        <SkyCard size="lg" label="Most snow right now">
          <span class="sky-eyebrow">Most snow · {SORT_LABEL[sort].toLowerCase()}{scope === "trip" ? " · your route" : ""}</span>
          <span class="sky-title">{hero.place.name}{hero.place.region ? `, ${hero.place.region}` : ""}</span>
          <span class="sky-number">{snow(metric(hero), units)}<small>{U}</small></span>
          <span class="sky-pill">{heaviest(hero.bars, units)} · {temp(hero.s.lo, units)} to {temp(hero.s.hi, units)}</span>
        </SkyCard>
      ) : (
        <SkyCard size="lg" label="Loading">
          <span class="sky-eyebrow">{loading ? "Checking the mountains…" : "Untracked"}</span>
          <span class="sky-title">{loading ? "Finding the deepest snow" : "Find the deepest snow"}</span>
        </SkyCard>
      )}

      {hero ? (
        <div class="hero-acts">
          {stopNo(hero.place)
            ? <button class="big-btn dark" onClick={() => openStop(trip.stops[stopNo(hero.place) - 1].id)}>Open stop {stopNo(hero.place)}</button>
            : watching(hero.place) ? <button class="big-btn" onClick={() => add(hero.place, "stop")}>Add to route</button>
            : <><button class="big-btn dark" onClick={() => add(hero.place, "stop")}><Icon name="plus" />Add to route</button><button class="big-btn" onClick={() => add(hero.place, "watch")}>Watch</button></>}
        </div>
      ) : null}

      <div class="controls">
        <div class="seg" role="group" aria-label="Which places">
          <button aria-pressed={scope === "na"} onClick={() => actions.setScope("na")}>North America</button>
          <button aria-pressed={scope === "trip"} onClick={() => actions.setScope("trip")}>My route</button>
        </div>
        <div class="seg" role="group" aria-label="Rank by">
          {(Object.keys(SORT_LABEL) as Sort[]).map(s => <button key={s} aria-pressed={sort === s} onClick={() => setSort(s)} aria-label={SORT_LABEL[s]}>{s === "next72" ? "72h" : "24h"}</button>)}
        </div>
      </div>

      <ReportCard intel={intel} />

      {scope === "trip" && !trip.stops.length ? (
        <div class="card empty-card">
          <b>No stops on this route yet.</b>
          <span>Add resorts in Plan, or switch to North America and add from there.</span>
          <button class="pill-btn dark" onClick={goPlan}>Add stops</button>
        </div>
      ) : rest.length ? (
        <section class="card list-card" aria-label={scope === "na" ? "Top 10 in North America" : "Your route"}>
          <div class="card-hd"><h3>{scope === "na" ? "Top 10 in North America" : "Your route"}</h3><span>{SORT_LABEL[sort]}</span></div>
          <ol class="row-list">{rest.map(r => renderRow(r))}</ol>
        </section>
      ) : null}

      {trip.watch.length ? (
        <section class="card list-card" aria-label="Watching">
          <div class="card-hd"><h3>Watching</h3><button class="textbtn" onClick={goPlan}>Edit</button></div>
          {watchRows.length ? <ul class="row-list">{watchRows.map(r => renderRow(r, true))}</ul> : <p class="muted">{trip.watch.map(w => w.name).join(", ")}</p>}
        </section>
      ) : null}

      <div class="foot">
        {bad ? <span class="warn">{bad.kind === "offline" ? "Offline · showing saved forecast" : "No connection"}</span>
          : <span>{fetchedAt ? `Updated ${ago(fetchedAt)}` : ""}</span>}
        <button class="textbtn" onClick={reload}><Icon name="reload" />Refresh</button>
      </div>
      <details class="about">
        <summary>About these numbers</summary>
        <p>Snow is the Open-Meteo weather model at each mountain's mid-elevation, converted from precipitation with temperature-based snow ratios. Every number on this screen comes from the same forecast. The snow report is written separately each morning from OpenSnow, OnTheSnow and others, so its amounts can differ. Check the resort's own report for what actually fell.</p>
      </details>
    </div>
  );
}

function useIntel() {
  const [intel, setIntel] = useState<Intel | null>(cachedIntel);
  useEffect(() => { fetchIntel().then(setIntel); }, []);
  return intel;
}

/** Today's forecaster report: the headline, with the picks behind a tap. */
function ReportCard({ intel }: { intel: Intel | null }) {
  const [open, setOpen] = useState(false);
  const picks = intel?.picks ?? [];
  if (!picks.length) return null;
  const when = new Date(intel!.updated);
  const old = Date.now() - +when > 3 * 86400000;
  return (
    <section class="card report-card" aria-label="Today's snow report">
      <button class="report-top" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span class="report-icon" aria-hidden="true"><Icon name="flake" /></span>
        <span class="report-text">
          <span class="report-lab">{old ? `Snow report · ${when.toLocaleDateString(undefined, { month: "short", day: "numeric" })}` : "Today's snow report"}</span>
          <span class="report-hl">{intel?.headline ?? picks[0].why}</span>
        </span>
        <Icon name={open ? "up" : "down"} />
      </button>
      {open ? (
        <ol class="report-picks">
          {picks.slice(0, 6).map((p, i) => (
            <li key={i}>
              <b>{p.place}</b>{p.region ? <span class="muted"> · {p.region}</span> : null}
              <p>{p.why}</p>
              {safeHttps(p.url) ? <a class="textbtn" href={safeHttps(p.url)} target="_blank" rel="noopener">{p.source || "Source"}</a> : null}
            </li>
          ))}
          {intel?.note ? <li class="muted">{intel.note}</li> : null}
        </ol>
      ) : null}
    </section>
  );
}
