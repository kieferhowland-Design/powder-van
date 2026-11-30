import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import { FLAG_LABEL, dailyBars, flagFor, placeKey, snow, snowUnit, stats, temp } from "../lib/forecast";
import type { Forecast, ResortStatus, SpotTag, Stop, Trip, Units } from "../lib/types";
import { SkyCard, artFor } from "./SkyCard";
import { Bars } from "./Bars";
import { Icon } from "./Icon";

export const TAG_LABEL: Record<SpotTag, string> = { ok: "Allowed", rep: "Reported", no: "Don't", pay: "Paid", mem: "Membership" };
const STATUS: Record<ResortStatus, [cls: string, icon: string, label: string]> = {
  yes: ["yes", "yes", "Sleep at resort: yes"], no: ["no", "no", "Sleep at resort: no"],
  call: ["call", "call", "Sleep at resort: call"], unknown: ["call", "call", "Sleep at resort: unknown"],
};
export const mapUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

interface Props {
  trip: Trip; units: Units; fc: Forecast | null;
  /** -1 = overview, otherwise index into trip.stops */
  index: number;
  setIndex: (i: number) => void;
  editStop: (id: string) => void;
  goPlan: () => void;
}

export function RouteView({ trip, units, fc, index, setIndex, editStop, goPlan }: Props) {
  const track = useRef<HTMLElement>(null);
  const n = trip.stops.length + 1; // overview + stops
  const slide = index + 1;
  const programmatic = useRef(false);

  // Scroll to the current slide when it changes from outside (tabs, links, buttons).
  useLayoutEffect(() => {
    const el = track.current; if (!el || !el.clientWidth) return;
    const target = slide * el.clientWidth;
    if (Math.abs(el.scrollLeft - target) > 2) {
      programmatic.current = true;
      el.scrollTo({ left: target, behavior: "auto" });
      setTimeout(() => (programmatic.current = false), 120);
    }
  }, [slide, trip.id, n]);

  useEffect(() => {
    const el = track.current; if (!el) return;
    let t: number | undefined;
    const onScroll = () => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        if (programmatic.current || !el.clientWidth) return;
        const i = Math.round(el.scrollLeft / el.clientWidth);
        if (i !== slide) setIndex(i - 1);
      }, 90);
    };
    const onResize = () => el.scrollTo({ left: slide * el.clientWidth });
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => { el.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onResize); clearTimeout(t); };
  }, [slide, setIndex]);

  const go = (i: number) => setIndex(Math.max(-1, Math.min(trip.stops.length - 1, i)));
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input,textarea")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
  };

  return (
    <>
      <main class="track" ref={track} tabIndex={0} aria-label="Route stops. Swipe or use arrow keys." onKeyDown={onKey}>
        <section class="slide" aria-label="Route overview">
          <div class="wrap">
            <SkyCard size="md" seed={0} label={trip.name}>
              <span class="sky-eyebrow">{trip.stops.length ? `${trip.stops[0].name} → ${trip.stops[trip.stops.length - 1].name}` : "No stops yet"}</span>
              <span class="sky-title big">{trip.name}</span>
            </SkyCard>
            {trip.stops.length ? (
              <>
                <p class="lede">{trip.stops.length} {trip.stops.length === 1 ? "stop" : "stops"}{trip.watch.length ? `, plus ${trip.watch.length} forecast-only` : ""}. Swipe for each stop.</p>
                <div class="stops">
                  {trip.stops.map((s, i) => (
                    <button key={s.id} onClick={() => go(i)}>
                      <span class="n">{i + 1}</span>
                      <span><span class="t">{s.name}</span><br /><span class="s">{s.details?.sleep.name ?? "No sleep spot yet"}</span></span>
                      {s.details ? <span class={`tag ${s.details.sleep.tag}`}>{TAG_LABEL[s.details.sleep.tag]}</span> : <span />}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div class="empty"><b>No stops yet.</b> Add resorts to build your route.</div>
                <div class="btnrow"><button class="primary" onClick={goPlan}><Icon name="plus" />Add stops</button></div>
              </>
            )}
          </div>
        </section>
        {trip.stops.map((s, i) => <StopSlide key={s.id} stop={s} i={i} units={units} fc={fc} edit={() => editStop(s.id)} />)}
      </main>
      <nav class="pager" aria-label="Stops">
        <button onClick={() => go(index - 1)} disabled={index <= -1} aria-label="Previous stop"><Icon name="l" /></button>
        <div class="dots" aria-hidden="true">{Array.from({ length: n }, (_, k) => <i key={k} class={k === slide ? "on" : ""} />)}</div>
        <button onClick={() => go(index + 1)} disabled={index >= trip.stops.length - 1} aria-label="Next stop"><Icon name="r" /></button>
      </nav>
    </>
  );
}

function StopSlide({ stop, i, units, fc, edit }: { stop: Stop; i: number; units: Units; fc: Forecast | null; edit: () => void }) {
  const d = stop.details;
  const series = fc?.byKey[placeKey(stop)];
  const x = stats(series);
  const U = snowUnit(units);
  return (
    <section class="slide" id={`stop-${stop.id}`} aria-label={`Stop ${i + 1}: ${stop.name}`}>
      <div class="wrap">
        <SkyCard size="md" scene="closeup" art={artFor(stop.id)} seed={i} label={`Stop ${i + 1}: ${stop.name}`}>
          <span class="sky-eyebrow">Stop {i + 1}{stop.region ? ` · ${stop.region}` : ""}</span>
          <span class="sky-title big">{stop.name}</span>
          {x ? <span class="sky-pill">{snow(x.next72, units)} {U} next 72 hrs{x.last24 >= 1.27 ? ` · ${snow(x.last24, units)} ${U} fresh` : ""}</span> : null}
        </SkyCard>
        {d ? (() => { const [cls, icon, label] = STATUS[d.status]; return <div class={`pill ${cls}`}><Icon name={icon} /><span>{label}.{d.statusText ? ` ${d.statusText}` : ""}</span></div>; })() : null}

        {d ? (
          <div class="sleep">
            <div class="lab"><Icon name="bed" />Cheapest legal pick<span class={`tg ${d.sleep.tag}`}>{TAG_LABEL[d.sleep.tag]}</span></div>
            <b>{d.sleep.name}</b>
            <p>{d.sleep.details}</p>
            <div class="acts">
              {d.sleep.mapQuery ? <a href={mapUrl(d.sleep.mapQuery)} target="_blank" rel="noopener"><Icon name="map" />Map</a> : null}
              {d.sleep.phone ? <a href={`tel:${d.sleep.phone.replace(/[^\d+]/g, "")}`}><Icon name="phone" />{d.sleep.phone}</a> : null}
            </div>
          </div>
        ) : (
          <div class="empty" style={{ margin: "16px 0" }}>
            <b>No sleep spot or amenities yet.</b> Research them automatically, or add what you know.
            <div class="btnrow"><button class="primary" onClick={edit}><Icon name="spark" />Add details</button></div>
          </div>
        )}

        {x && series ? (() => {
          const f = flagFor(x.next72);
          const bars = dailyBars(series);
          return (
            <div class="snowcard">
              <div class="hd"><b>{snow(x.next72, units)} {U} next 72 hrs</b><span class={`flag ${f}`}>{FLAG_LABEL[f]}</span></div>
              <Bars bars={bars} max={Math.max(5, ...bars.map(b => b.snow))} units={units} />
              <div class="meta"><span>Last 24 hrs <b>{snow(x.last24, units)} {U}</b></span><span>Week <b>{snow(x.week, units)} {U}</b></span><span><b>{temp(x.lo, units)} to {temp(x.hi, units)}</b></span></div>
            </div>
          );
        })() : null}

        {d ? (
          <>
            <div class="grid">
              <Cell icon="bolt" k="Power" v={d.amenities.power} />
              <Cell icon="drop" k="Water" v={d.amenities.water} />
              <Cell icon="shower" k="Showers" v={d.amenities.shower} />
              <Cell icon="gen" k="Generator" v={d.amenities.generator} />
              <Cell icon="dump" k="Dump" v={d.amenities.dump} />
              <Cell icon="gym" k="Gym" v={d.amenities.gym} />
            </div>
            {d.options.length ? (
              <>
                <details class="more">
                <summary>Free and cheap spots<span class="count">{d.options.length}</span></summary>
                <ul class="free">
                  {d.options.map((o, k) => (
                    <li key={k}>
                      <div class="top"><b>{o.name}</b><span class={`tag ${o.tag}`}>{TAG_LABEL[o.tag]}</span></div>
                      <p>{o.details}</p>
                      {o.mapQuery ? <a href={mapUrl(o.mapQuery)} target="_blank" rel="noopener"><Icon name="map" />Map</a> : null}
                    </li>
                  ))}
                </ul>
                </details>
              </>
            ) : null}
            {d.notes.length ? (
              <details class="more">
                <summary>Heads up<span class="count">{d.notes.length}</span></summary>
                <ul class="notes">{d.notes.map((t, k) => <li key={k}><Icon name="alert" /><span>{t}</span></li>)}</ul>
              </details>
            ) : null}
            <p class="small">
              {d.source === "ai" ? `Researched by Claude${d.researchedAt ? ` on ${new Date(d.researchedAt).toLocaleDateString()}` : ""}. Check before you rely on it. ` : d.source === "manual" ? "Your notes. " : "Prices and policies as posted, Nov 2026. "}
              Rules change, so confirm a week before you arrive.
            </p>
            {d.sources?.length ? <ul class="sources">{d.sources.slice(0, 6).map(u => <li key={u}><a href={u} target="_blank" rel="noopener">{u.replace(/^https:\/\/(www\.)?/, "").slice(0, 60)}</a></li>)}</ul> : null}
            <div class="btnrow"><button class="secondary" onClick={edit}><Icon name="plan" />Edit stop</button></div>
          </>
        ) : null}
      </div>
    </section>
  );
}

function Cell({ icon, k, v }: { icon: string; k: string; v: string }) {
  return <div class="cell"><div class="k"><Icon name={icon} />{k}</div><div class="v">{v || "Not known"}</div></div>;
}
