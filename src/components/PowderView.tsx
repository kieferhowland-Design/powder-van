import { useEffect, useState } from "preact/hooks";
import { FLAG_LABEL, dailyBars, flagFor, placeKey, snow, snowUnit, stats, temp, wind, type SnowStats } from "../lib/forecast";
import { cachedIntel, fetchIntel, safeHttps, type Intel } from "../lib/intel";
import { actions, type Scope } from "../lib/store";
import type { Forecast, HourlySeries, Place, Trip, Units } from "../lib/types";
import { ago, type ForecastStatus } from "../lib/useForecast";
import { Band } from "./Band";
import { Bars } from "./Bars";
import { Icon } from "./Icon";

type Sort = "next72" | "last24";
const SORT_LABEL: Record<Sort, string> = { next72: "Next 72 hrs", last24: "Last 24 hrs" };

interface Props {
  trip: Trip; units: Units; scope: Scope;
  fc: Forecast | null; status: ForecastStatus; reload: () => void;
  naPlaces: Place[]; naFc: Forecast | null; naStatus: ForecastStatus;
  openStop: (id: string) => void; goPlan: () => void; toast: (m: string) => void;
}

interface Row { place: Place; s: SnowStats; series: HourlySeries }

export function PowderView({ trip, units, scope, fc, status, reload, naPlaces, naFc, naStatus, openStop, goPlan, toast }: Props) {
  const U = snowUnit(units);
  const [sort, setSort] = useState<Sort>("next72");
  const [open, setOpen] = useState<string | null>(null);

  // One lookup for every number on this screen, so a place shows the same figures wherever it appears.
  // The trip forecast is fresher for trip places, so it wins over the North America scan.
  const byKey: Record<string, HourlySeries> = { ...(naFc?.byKey ?? {}), ...(fc?.byKey ?? {}) };
  const tripPlaces: Place[] = [...trip.stops, ...trip.watch];
  const tripKeys = new Set(tripPlaces.map(placeKey));
  const stopNo = (p: Place) => trip.stops.findIndex(s => placeKey(s) === placeKey(p)) + 1;
  const watching = (p: Place) => trip.watch.some(w => placeKey(w) === placeKey(p));

  const pool = scope === "na" ? naPlaces : tripPlaces;
  const rows: Row[] = pool
    .map(place => { const series = byKey[placeKey(place)]; const s = stats(series); return s && series ? { place, s, series } : null; })
    .filter((r): r is Row => r !== null)
    .sort((a, b) => sort === "next72" ? b.s.next72 - a.s.next72 || b.s.last24 - a.s.last24 : b.s.last24 - a.s.last24 || b.s.next72 - a.s.next72);
  const hero = rows[0] ?? null;
  const limit = scope === "na" ? 10 : rows.length;
  const max = Math.max(5, ...rows.slice(0, limit).flatMap(r => dailyBars(r.series).map(b => b.snow)));
  const loading = (scope === "na" ? naStatus : status).kind === "loading" && !rows.length;
  const fetchedAt = scope === "na" ? (naFc ?? fc)?.fetchedAt : fc?.fetchedAt;
  const bad = [status, naStatus].find(x => x.kind === "offline" || x.kind === "none");

  const add = (p: Place, as: "stop" | "watch") => {
    if (as === "stop") actions.addStop(trip.id, p); else actions.addWatch(trip.id, p);
    toast(as === "stop" ? `Added ${p.name} to your route` : `Watching ${p.name}`);
  };
  const tag = (p: Place) => {
    const n = stopNo(p);
    return n ? <span class="chip-s">Stop {n}</span> : watching(p) ? <span class="chip-s">Watching</span> : null;
  };
  const metric = (r: Row) => (sort === "next72" ? r.s.next72 : r.s.last24);

  if (scope === "trip" && !tripPlaces.length) {
    return (
      <div class="wrap">
        <SnowReport />
        <Controls scope={scope} sort={sort} setSort={setSort} />
        <div class="empty" style={{ marginTop: "16px" }}><b>No places in this trip yet.</b> Add resorts in Plan, or switch to North America and add from there.</div>
        <div class="btnrow"><button class="primary" onClick={goPlan}><Icon name="plus" />Add places</button></div>
      </div>
    );
  }

  return (
    <div class="wrap">
      <SnowReport />
      <Controls scope={scope} sort={sort} setSort={setSort} />

      {hero ? (
        <section class="best" aria-label="Number one right now">
          <span class="lab">#1 · {SORT_LABEL[sort]} · {scope === "na" ? "North America" : trip.name}</span>
          <div class="row">
            <span class="name">{hero.place.name}</span>
            <span class="amt">{snow(metric(hero), units)}<small>{U}</small></span>
          </div>
          <div class="hero-sub">
            <span>{hero.place.region}</span>{tag(hero.place)}
            {(sort === "next72" ? hero.s.last24 : hero.s.next72) >= 1.27 ? <>
              <span class="dot">·</span>
              <span>{sort === "next72" ? `${snow(hero.s.last24, units)} ${U} last 24 hrs` : `${snow(hero.s.next72, units)} ${U} next 72 hrs`}</span>
            </> : null}
          </div>
          <div class="best-acts">
            {stopNo(hero.place)
              ? <button class="btn" onClick={() => openStop(trip.stops[stopNo(hero.place) - 1].id)}><Icon name="r" />Open stop</button>
              : watching(hero.place) ? null
              : <><button class="btn" onClick={() => add(hero.place, "stop")}><Icon name="plus" />Add to route</button><button class="btn" onClick={() => add(hero.place, "watch")}><Icon name="eye" />Watch</button></>}
          </div>
        </section>
      ) : loading ? (
        <div class="best skeleton" aria-busy="true"><span class="lab">Checking {scope === "na" ? "North America" : "your trip"}…</span><span class="spinner" /></div>
      ) : null}

      <div class="meta-line">
        {bad ? <span class="warn">{bad.kind === "offline" ? "Offline · saved forecast" : "No connection"}</span>
          : <span>{fetchedAt ? `Updated ${ago(fetchedAt)}` : ""}</span>}
        <button class="textbtn" onClick={reload} aria-label="Refresh forecast"><Icon name="reload" />Refresh</button>
      </div>

      {rows.length ? (
        <ol class="pr-list" aria-label={`Ranked by ${SORT_LABEL[sort].toLowerCase()}`}>
          {rows.slice(0, limit).map((r, i) => {
            const k = placeKey(r.place);
            const isOpen = open === k;
            const f = flagFor(r.s.next72);
            return (
              <li key={k} class={`pr${isOpen ? " open" : ""}${tripKeys.has(k) ? " mine" : ""}`}>
                <button class="pr-top" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : k)}>
                  <span class="rk">{i + 1}</span>
                  <span class="pr-name"><span class="nm">{r.place.name}</span><span class="rg">{r.place.region}{tag(r.place)}</span></span>
                  <span class="pr-amt"><b>{snow(metric(r), units)}</b><small>{U}</small></span>
                </button>
                {isOpen ? (
                  <div class="pr-more">
                    <Bars bars={dailyBars(r.series)} max={max} units={units} />
                    <div class="facts">
                      <span><small>Next 72 hrs</small><b>{snow(r.s.next72, units)} {U}</b></span>
                      <span><small>Last 24 hrs</small><b>{snow(r.s.last24, units)} {U}</b></span>
                      <span><small>Temp</small><b>{temp(r.s.lo, units)}/{temp(r.s.hi, units)}</b></span>
                      {r.s.wind !== null ? <span><small>Wind</small><b>{wind(r.s.wind, units)}</b></span> : <span><small>Outlook</small><b class={`fl-${f}`}>{FLAG_LABEL[f]}</b></span>}
                    </div>
                    <div class="pr-acts">
                      {stopNo(r.place) ? <button class="secondary" onClick={() => openStop(trip.stops[stopNo(r.place) - 1].id)}><Icon name="r" />Open stop</button>
                        : watching(r.place) ? null
                        : <><button class="secondary" onClick={() => add(r.place, "stop")}><Icon name="plus" />Add to route</button><button class="secondary" onClick={() => add(r.place, "watch")}><Icon name="eye" />Watch</button></>}
                      <a class="textbtn" href={`https://www.google.com/search?q=${encodeURIComponent(`${r.place.name} snow report`)}`} target="_blank" rel="noopener"><Icon name="link" />Snow report</a>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : !loading ? <div class="empty" style={{ marginTop: "12px" }}>No forecast yet. Tap Refresh once you have signal.</div> : null}

      <details class="about">
        <summary>About these numbers</summary>
        <p>Snow is the Open-Meteo weather model at each mountain's mid-elevation, converted from precipitation with temperature-based snow ratios. Every list on this screen uses the same numbers. Models miss local effects, so check the resort's snow stake for what actually fell. The forecaster report is written separately each morning from OpenSnow, OnTheSnow and others, so its amounts can differ.</p>
      </details>
    </div>
  );
}

function Controls({ scope, sort, setSort }: { scope: Scope; sort: Sort; setSort: (s: Sort) => void }) {
  return (
    <div class="controls">
      <div class="seg" role="group" aria-label="Which places">
        <button aria-pressed={scope === "na"} onClick={() => actions.setScope("na")}>North America</button>
        <button aria-pressed={scope === "trip"} onClick={() => actions.setScope("trip")}>My trip</button>
      </div>
      <div class="seg small" role="group" aria-label="Rank by">
        {(Object.keys(SORT_LABEL) as Sort[]).map(s => <button key={s} aria-pressed={sort === s} onClick={() => setSort(s)}>{s === "next72" ? "72 hrs" : "24 hrs"}</button>)}
      </div>
    </div>
  );
}

/** The morning forecaster report, set over the mountain scene at the top of the Powder tab. */
function SnowReport() {
  const [intel, setIntel] = useState<Intel | null>(cachedIntel);
  const [all, setAll] = useState(false);
  useEffect(() => { fetchIntel().then(setIntel); }, []);
  const when = intel ? new Date(intel.updated) : null;
  const day = when && !isNaN(+when) ? when.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : "";
  const old = when ? Date.now() - +when > 3 * 86400000 : false;
  const picks = intel?.picks ?? [];
  const shown = all ? picks.slice(0, 6) : picks.slice(0, 3);
  return (
    <>
      <div class="bleed">
        <Band seed={7} tall>
          {picks.length ? (
            <>
              <span class="eyebrow">Today's snow report{day ? ` · ${day}` : ""}{old ? " · not updated recently" : ""}</span>
              {intel?.headline ? <span class="big">{intel.headline}</span> : null}
            </>
          ) : (
            <>
              <span class="eyebrow">Untracked</span>
              <span class="big">Find the deepest snow. Know where to sleep.</span>
            </>
          )}
        </Band>
      </div>
      {picks.length ? (
        <section class="report" aria-label="Forecaster picks">
          <ol>
            {shown.map((p, i) => (
              <li key={i}>
                <span class="n">{i + 1}</span>
                <div>
                  <b>{p.place}</b>{p.region ? <span class="rg">{p.region}</span> : null}
                  <p>{p.why}</p>
                  {safeHttps(p.url) ? <a class="link" href={safeHttps(p.url)} target="_blank" rel="noopener"><Icon name="link" />{p.source || "Source"}</a> : null}
                </div>
              </li>
            ))}
          </ol>
          {all && intel?.note ? <p class="note">{intel.note}</p> : null}
          {picks.length > 3 || intel?.note ? <button class="textbtn" onClick={() => setAll(!all)}>{all ? "Show less" : `Show all ${picks.length} picks`}<Icon name={all ? "up" : "down"} /></button> : null}
        </section>
      ) : null}
    </>
  );
}
