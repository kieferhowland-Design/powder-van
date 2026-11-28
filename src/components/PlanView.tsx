import { actions } from "../lib/store";
import { elevation } from "../lib/forecast";
import type { Trip, Units } from "../lib/types";
import { Icon } from "./Icon";

interface Props {
  trip: Trip; units: Units;
  openAdd: (as: "stop" | "watch") => void;
  editStop: (id: string) => void;
  openStop: (id: string) => void;
  share: () => void;
  openTrips: () => void;
  confirm: (title: string, body: string, action: string, run: () => void) => void;
}

export function PlanView({ trip, units, openAdd, editStop, openStop, share, openTrips, confirm }: Props) {
  return (
    <div class="wrap">
      <div class="section-hd" style={{ marginTop: "16px" }}>
        <h2 style={{ margin: 0 }}>{trip.name}</h2>
      </div>
      <div class="btnrow" style={{ marginTop: 0 }}>
        <button class="primary" onClick={share}><Icon name="share" />Share trip</button>
        <button class="secondary" onClick={openTrips}><Icon name="route" />All trips</button>
      </div>

      <div class="section-hd"><h3>Route stops</h3><button class="textbtn" onClick={() => openAdd("stop")}><Icon name="plus" />Add stop</button></div>
      {trip.stops.length ? (
        <ul class="rows" aria-label="Route stops in order">
          {trip.stops.map((s, i) => (
            <li key={s.id}>
              <div class="row">
                <button class="row-btn" onClick={() => openStop(s.id)} aria-label={`Open stop ${i + 1}, ${s.name}`}>
                  <span class="t">{i + 1}. {s.name}{s.details?.source === "ai" ? <span class="badge ai">AI</span> : null}{!s.details ? <span class="badge">No details</span> : null}</span><br />
                  <span class="s">{s.region}{s.region ? " · " : ""}{elevation(s.elev, units)}</span>
                </button>
                <div class="row-ctl">
                  <button class="iconbtn" onClick={() => actions.moveStop(trip.id, s.id, -1)} disabled={i === 0} aria-label={`Move ${s.name} earlier`}><Icon name="up" /></button>
                  <button class="iconbtn" onClick={() => actions.moveStop(trip.id, s.id, 1)} disabled={i === trip.stops.length - 1} aria-label={`Move ${s.name} later`}><Icon name="down" /></button>
                  <button class="iconbtn" onClick={() => editStop(s.id)} aria-label={`Edit ${s.name}`}><Icon name="plan" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : <div class="empty"><b>No stops yet.</b> Add the resorts you're driving to, in order.</div>}

      <div class="section-hd"><h3>Forecast only</h3><button class="textbtn" onClick={() => openAdd("watch")}><Icon name="plus" />Add place</button></div>
      <p class="small" style={{ margin: "0 0 8px" }}>Places you want snow numbers for without adding them to the route.</p>
      {trip.watch.length ? (
        <ul class="rows" aria-label="Forecast-only places">
          {trip.watch.map(w => (
            <li key={w.id}>
              <div class="row">
                <div><span class="t">{w.name}</span><br /><span class="s">{w.region}{w.region ? " · " : ""}{elevation(w.elev, units)}</span></div>
                <div class="row-ctl">
                  <button class="iconbtn" onClick={() => actions.toggleWatch(trip.id, w.id)} aria-label={`Add ${w.name} to the route`}><Icon name="plus" /></button>
                  <button class="iconbtn" onClick={() => confirm(`Remove ${w.name}?`, "It will no longer appear on the Powder tab.", "Remove", () => actions.removePlace(trip.id, w.id))} aria-label={`Remove ${w.name}`}><Icon name="trash" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : <div class="empty">None yet.</div>}
    </div>
  );
}
