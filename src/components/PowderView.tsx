import { useEffect, useState } from "preact/hooks";
import { FLAG_LABEL, PAST_DAYS, flagFor, placeKey, rank, snow, snowUnit, temp, wind } from "../lib/forecast";
import { cachedIntel, fetchIntel, safeHttps, type Intel } from "../lib/intel";
import type { Forecast, Place, Trip, Units } from "../lib/types";
import { ago, type ForecastStatus } from "../lib/useForecast";
import { Bars } from "./Bars";
import { Icon } from "./Icon";

const TAG_WORD = { ok: "allowed", rep: "reported", no: "not allowed", pay: "paid", mem: "membership" } as const;

interface Props { trip: Trip; units: Units; fc: Forecast | null; status: ForecastStatus; reload: () => void; openStop: (id: string) => void; goPlan: () => void }

export function PowderView({ trip, units, fc, status, reload, openStop, goPlan }: Props) {
  const U = snowUnit(units);
  const isStop = (p: Place) => trip.stops.some(s => s.id === p.id);
  const all: Place[] = [...trip.stops, ...trip.watch];
  const ranked = rank(all, fc);
  const best = ranked.find(r => isStop(r.place));
  const beat = ranked[0] && best && ranked[0] !== best ? ranked[0] : null;
  const max = Math.max(5, ...ranked.map(r => Math.max(...(fc!.byKey[placeKey(r.place)]?.snow ?? [0]))));

  if (!all.length) {
    return (
      <div class="wrap">
        <h2>Where's the powder?</h2>
        <div class="empty"><b>This trip has no places yet.</b> Add resorts in Plan to see their snow forecasts ranked here.</div>
        <div class="btnrow"><button class="primary" onClick={goPlan}><Icon name="plus" />Add places</button></div>
      </div>
    );
  }

  return (
    <div class="wrap">
      {best ? (
        <div class="best">
          <span class="lab">Best bet · next 3 days</span>
          <div class="row"><span class="name">{best.place.name}</span><span class="amt">{snow(best.stats.next3, units)}<small>{U}</small></span></div>
          <p>
            {(() => { const s = trip.stops.find(x => x.id === best.place.id); return s?.details ? `Sleep at ${s.details.sleep.name} (${TAG_WORD[s.details.sleep.tag]}). ` : ""; })()}
            {snow(best.stats.week, units)} {U} over the week.
            {beat ? ` Off-route, ${beat.place.name} is getting more: ${snow(beat.stats.next3, units)} ${U}.` : ""}
          </p>
          <button class="btn" onClick={() => openStop(best.place.id)}><Icon name="r" />Open stop {trip.stops.findIndex(s => s.id === best.place.id) + 1}</button>
        </div>
      ) : null}

      <StatusLine status={status} fc={fc} reload={reload} />
      <IntelCard />

      {ranked.length ? (
        <ol class="board" aria-label="Places ranked by snow in the next 3 days">
          {ranked.map((r, i) => {
            const stop = isStop(r.place);
            const f = flagFor(r.stats.next3);
            const series = fc!.byKey[placeKey(r.place)];
            const head = (
              <>
                <span class="rk">{i + 1}</span>
                <span><span class="nm">{r.place.name}</span><br /><span class="rg">{r.place.region}{r.place.region ? " · " : ""}{stop ? `stop ${trip.stops.findIndex(s => s.id === r.place.id) + 1}` : "forecast only"}</span></span>
                <span class="tot">{snow(r.stats.next3, units)}<small>{U}</small><span>next 3 days</span></span>
              </>
            );
            return (
              <li key={r.place.id}>
                {stop
                  ? <button class="top row-btn" onClick={() => openStop(r.place.id)} aria-label={`${r.place.name}, ${snow(r.stats.next3, units)} ${U} in the next 3 days. Open stop.`}>{head}</button>
                  : <div class="top">{head}</div>}
                <Bars series={series} days={fc!.days} max={max} units={units} />
                <div class="meta">
                  <span class={`flag ${f}`}>{FLAG_LABEL[f]}</span>
                  <span>Last {PAST_DAYS} days <b>{snow(r.stats.past, units)} {U}</b></span>
                  <span>Week <b>{snow(r.stats.week, units)} {U}</b></span>
                  <span><b>{temp(r.stats.lo, units)} to {temp(r.stats.hi, units)}</b></span>
                  <span>Wind <b>{wind(r.stats.wind, units)}</b></span>
                </div>
              </li>
            );
          })}
        </ol>
      ) : status.kind !== "loading" ? (
        <ul class="board">
          {all.map(p => (
            <li key={p.id}><div class="top"><span class="rk">·</span><span><span class="nm">{p.name}</span><br /><span class="rg">{p.region}</span></span><span /></div>
              <a class="link" href={`https://www.google.com/search?q=${encodeURIComponent(`${p.name} snow report`)}`} target="_blank" rel="noopener"><Icon name="link" />Snow report</a></li>
          ))}
        </ul>
      ) : null}
      <p class="scale">Bars share one scale, so a taller bar means more snow anywhere on the list. Pale bars are the last {PAST_DAYS} days. Snowfall is the Open-Meteo model at each mountain's mid-elevation, not the resort's own report.</p>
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
