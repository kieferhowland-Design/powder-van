import { useEffect, useState } from "preact/hooks";
import { FLAG_LABEL, dailyBars, flagFor, freshest, placeKey, rank, snow, snowUnit, temp, wind, type Ranked } from "../lib/forecast";
import { cachedIntel, fetchIntel, safeHttps, type Intel } from "../lib/intel";
import { actions } from "../lib/store";
import type { Forecast, Place, Trip, Units } from "../lib/types";
import { ago, type ForecastStatus } from "../lib/useForecast";
import { Bars } from "./Bars";
import { Icon } from "./Icon";

const TAG_WORD = { ok: "allowed", rep: "reported", no: "not allowed", pay: "paid", mem: "membership" } as const;

interface Props {
  trip: Trip; units: Units;
  fc: Forecast | null; status: ForecastStatus; reload: () => void;
  /** North America scan: every ski area in the catalog plus the trip's places. */
  naPlaces: Place[]; naFc: Forecast | null; naStatus: ForecastStatus;
  openStop: (id: string) => void; goPlan: () => void; toast: (m: string) => void;
}

export function PowderView({ trip, units, fc, status, reload, naPlaces, naFc, naStatus, openStop, goPlan, toast }: Props) {
  const U = snowUnit(units);
  const tripPlaces: Place[] = [...trip.stops, ...trip.watch];
  const inTrip = (p: Place) => tripPlaces.find(t => placeKey(t) === placeKey(p) || t.name === p.name);
  const stopNo = (p: Place) => { const i = trip.stops.findIndex(s => placeKey(s) === placeKey(p) || s.name === p.name); return i >= 0 ? i + 1 : 0; };

  const ranked = rank(tripPlaces, fc);
  const routeBest = ranked.find(r => trip.stops.some(s => s.id === r.place.id)) ?? null;
  const na = rank(naPlaces, naFc);
  const naBest = na[0] ?? null;
  const fresh = freshest(na.length ? na : ranked);
  const max = Math.max(5, ...ranked.flatMap(r => dailyBars(fc!.byKey[placeKey(r.place)]).map(b => b.snow)));

  const add = (p: Place, as: "stop" | "watch") => {
    if (as === "stop") actions.addStop(trip.id, p); else actions.addWatch(trip.id, p);
    toast(as === "stop" ? `Added ${p.name} to your route` : `Watching ${p.name}`);
  };

  return (
    <div class="wrap">
      {naBest ? (
        <BestCard r={naBest} units={units} label="Best bet in North America · next 72 hrs"
          detail={(() => {
            const t = inTrip(naBest.place);
            const n = stopNo(naBest.place);
            const s = n ? trip.stops[n - 1] : undefined;
            if (s?.details) return `On your route. Sleep at ${s.details.sleep.name} (${TAG_WORD[s.details.sleep.tag]}).`;
            if (n) return "On your route.";
            if (t) return "On your forecast-only list.";
            return `${naBest.place.region}. Not on your trip yet.`;
          })()}
          actions={stopNo(naBest.place)
            ? <button class="btn" onClick={() => openStop(trip.stops[stopNo(naBest.place) - 1].id)}><Icon name="r" />Open stop {stopNo(naBest.place)}</button>
            : inTrip(naBest.place) ? null
            : <><button class="btn" onClick={() => add(naBest.place, "stop")}><Icon name="plus" />Add to route</button><button class="btn" onClick={() => add(naBest.place, "watch")}><Icon name="eye" />Watch</button></>}
          extra={<>
            {fresh && fresh.stats.last24 >= 2.5 ? <p>Freshest right now: <b>{fresh.place.name}</b>, {snow(fresh.stats.last24, units)} {U} over the last 24 hrs.</p> : null}
            {routeBest && routeBest.place.name !== naBest.place.name ? <p>Best on your route: <b>{routeBest.place.name}</b>, {snow(routeBest.stats.next72, units)} {U}.</p> : null}
          </>} />
      ) : routeBest ? (
        <BestCard r={routeBest} units={units} label="Best on your route · next 72 hrs"
          detail={(() => { const s = trip.stops.find(x => x.id === routeBest.place.id); return s?.details ? `Sleep at ${s.details.sleep.name} (${TAG_WORD[s.details.sleep.tag]}).` : ""; })()}
          actions={<button class="btn" onClick={() => openStop(routeBest.place.id)}><Icon name="r" />Open stop {stopNo(routeBest.place)}</button>} />
      ) : null}

      <StatusLine status={status} fc={fc} reload={reload} />
      <IntelCard />

      <div class="section-hd"><h3>Your trip</h3><span class="small" style={{ margin: 0 }}>Ranked by the next 72 hrs</span></div>
      {!tripPlaces.length ? (
        <>
          <div class="empty"><b>This trip has no places yet.</b> Add resorts in Plan, or add one from the North America list below.</div>
          <div class="btnrow"><button class="primary" onClick={goPlan}><Icon name="plus" />Add places</button></div>
        </>
      ) : ranked.length ? (
        <ol class="board" aria-label="Your trip, ranked by snow in the next 72 hours">
          {ranked.map((r, i) => {
            const stop = trip.stops.some(s => s.id === r.place.id);
            const f = flagFor(r.stats.next72);
            const head = (
              <>
                <span class="rk">{i + 1}</span>
                <span><span class="nm">{r.place.name}</span><br /><span class="rg">{r.place.region}{r.place.region ? " · " : ""}{stop ? `stop ${stopNo(r.place)}` : "forecast only"}</span></span>
                <span class="tot">{snow(r.stats.next72, units)}<small>{U}</small><span>next 72 hrs</span></span>
              </>
            );
            return (
              <li key={r.place.id}>
                {stop
                  ? <button class="top row-btn" onClick={() => openStop(r.place.id)} aria-label={`${r.place.name}, ${snow(r.stats.next72, units)} ${U} in the next 72 hours. Open stop.`}>{head}</button>
                  : <div class="top">{head}</div>}
                <Bars bars={dailyBars(fc!.byKey[placeKey(r.place)])} max={max} units={units} />
                <div class="meta">
                  <span class={`flag ${f}`}>{FLAG_LABEL[f]}</span>
                  <span>Last 24 hrs <b>{snow(r.stats.last24, units)} {U}</b></span>
                  <span>Week <b>{snow(r.stats.week, units)} {U}</b></span>
                  <span><b>{temp(r.stats.lo, units)} to {temp(r.stats.hi, units)}</b></span>
                  {r.stats.wind !== null ? <span>Wind <b>{wind(r.stats.wind, units)}</b></span> : null}
                </div>
                <a class="link" href={`https://www.google.com/search?q=${encodeURIComponent(`${r.place.name} snow report`)}`} target="_blank" rel="noopener"><Icon name="link" />Resort snow report</a>
              </li>
            );
          })}
        </ol>
      ) : status.kind !== "loading" ? (
        <ul class="board">
          {tripPlaces.map(p => (
            <li key={p.id}><div class="top"><span class="rk">·</span><span><span class="nm">{p.name}</span><br /><span class="rg">{p.region}</span></span><span /></div>
              <a class="link" href={`https://www.google.com/search?q=${encodeURIComponent(`${p.name} snow report`)}`} target="_blank" rel="noopener"><Icon name="link" />Snow report</a></li>
          ))}
        </ul>
      ) : null}

      {na.length ? (
        <>
          <div class="section-hd"><h3>Top 10 in North America</h3><span class="small" style={{ margin: 0 }}>Next 72 hrs</span></div>
          <ol class="rows" aria-label="Top 10 ski areas in North America by snow in the next 72 hours">
            {na.slice(0, 10).map((r, i) => {
              const there = inTrip(r.place);
              return (
                <li key={placeKey(r.place)}>
                  <div class="row">
                    <div>
                      <span class="t">{i + 1}. {r.place.name}{there ? <span class="badge">{stopNo(r.place) ? `Stop ${stopNo(r.place)}` : "Watching"}</span> : null}</span><br />
                      <span class="s"><b>{snow(r.stats.next72, units)} {U}</b> next 72 hrs{r.stats.last24 >= 1.27 ? ` · ${snow(r.stats.last24, units)} ${U} last 24 hrs` : ""} · {r.place.region}</span>
                    </div>
                    {there ? null : <button class="iconbtn" onClick={() => add(r.place, "watch")} aria-label={`Watch ${r.place.name}`}><Icon name="plus" /></button>}
                  </div>
                </li>
              );
            })}
          </ol>
          {naStatus.kind === "offline" && naFc ? <p class="small">North America list saved {ago(naFc.fetchedAt)}.</p> : null}
        </>
      ) : naStatus.kind === "loading" ? <p class="status" role="status"><span><span class="spinner" /> Checking every ski area in North America…</span></p> : null}

      <p class="scale">Snowfall comes from the Open-Meteo weather models at each mountain's mid-elevation. It's converted from precipitation with temperature-based snow ratios, so dry, cold snow isn't undercounted. Models still miss local effects, so check the resort's snow stake for what actually fell.</p>
    </div>
  );
}

function BestCard({ r, units, label, detail, actions: acts, extra }: { r: Ranked<Place>; units: Units; label: string; detail: string; actions: preact.ComponentChildren; extra?: preact.ComponentChildren }) {
  return (
    <div class="best">
      <span class="lab">{label}</span>
      <div class="row"><span class="name">{r.place.name}</span><span class="amt">{snow(r.stats.next72, units)}<small>{snowUnit(units)}</small></span></div>
      <p>{detail}{r.stats.last24 >= 1.27 ? ` ${snow(r.stats.last24, units)} ${snowUnit(units)} fell in the last 24 hrs.` : ""}</p>
      {extra}
      {acts ? <div class="best-acts">{acts}</div> : null}
    </div>
  );
}

function StatusLine({ status, fc, reload }: { status: ForecastStatus; fc: Forecast | null; reload: () => void }) {
  const refresh = <button onClick={reload}><Icon name="reload" />Refresh</button>;
  const why = (r: string) => (r === "limit" ? "The forecast service is busy." : r === "server" ? "The forecast service had a problem." : "You're offline.");
  switch (status.kind) {
    case "loading": return <p class="status" role="status"><span><span class="spinner" /> Loading forecast…</span></p>;
    case "live": return <p class="status"><span>Updated {fc ? ago(fc.fetchedAt) : ""}</span>{refresh}</p>;
    case "offline": return <p class="status warn" role="status"><span>{why(status.reason)} Showing the forecast saved {fc ? ago(fc.fetchedAt) : ""}.</span>{refresh}</p>;
    case "none": return <p class="status warn" role="status"><span>{why(status.reason)} No forecast saved yet. Tap Refresh once you have signal, or check each resort's snow report.</span>{refresh}</p>;
  }
}

function IntelCard() {
  const [intel, setIntel] = useState<Intel | null>(cachedIntel);
  useEffect(() => { fetchIntel().then(setIntel); }, []);
  if (!intel?.picks?.length) return null;
  const when = new Date(intel.updated);
  const old = Date.now() - +when > 3 * 86400000;
  return (
    <section class="intel" aria-label="Daily powder report">
      <div class="ih"><h3>Daily powder report</h3><span>{isNaN(+when) ? "" : when.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span></div>
      {old ? <p class="small" style={{ marginTop: "4px" }}>This report is more than 3 days old.</p> : null}
      {intel.headline ? <p class="hl">{intel.headline}</p> : null}
      <ol>
        {intel.picks.slice(0, 6).map((p, i) => (
          <li key={i}><b>{p.place}</b>{p.region ? <> <span class="rg">{p.region}</span></> : null}<p>{p.why}</p>
            {safeHttps(p.url) ? <a class="link" href={safeHttps(p.url)} target="_blank" rel="noopener"><Icon name="link" />{p.source || "Source"}</a> : null}</li>
        ))}
      </ol>
      {intel.note ? <p class="small">{intel.note}</p> : null}
    </section>
  );
}
