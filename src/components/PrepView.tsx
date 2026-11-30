import { useState } from "preact/hooks";
import { actions } from "../lib/store";
import type { Trip } from "../lib/types";
import { SkyCard } from "./SkyCard";
import { Icon } from "./Icon";

const CANADA = /\b(BC|AB|Alberta|British Columbia|Quebec|Ontario|Yukon|Newfoundland|Nova Scotia|New Brunswick|Canada)\b/i;
const PARKS = /\bNP\b|National Park/i;

function Cell({ icon, k, v }: { icon: string; k: string; v: string }) {
  return <div class="cell wide"><div class="k"><Icon name={icon} />{k}</div><div class="v">{v}</div></div>;
}

export function PrepView({ trip }: { trip: Trip }) {
  const [text, setText] = useState("");
  const done = trip.checklist.filter(c => c.done).length;
  const regions = trip.stops.map(s => s.region).join(" ");
  const canada = CANADA.test(regions), parks = PARKS.test(regions);
  const add = (e: Event) => { e.preventDefault(); actions.addChecklistItem(trip.id, text); setText(""); };

  return (
    <div class="wrap">
      <SkyCard size="sm" seed={11} label="Before you go">
        <span class="sky-eyebrow">Bookings, passes, tires</span>
        <span class="sky-title big">Before you go</span>
      </SkyCard>

      <h3>Booking checklist {trip.checklist.length ? <span class="progress">{done} of {trip.checklist.length}</span> : null}</h3>
      <div class="check">
        {trip.checklist.map(c => (
          <div key={c.id} style={{ display: "flex", gap: "8px", alignItems: "stretch" }}>
            <label for={`ck-${c.id}`} style={{ flex: 1 }}>
              <input type="checkbox" id={`ck-${c.id}`} checked={c.done} onChange={() => actions.toggleChecklistItem(trip.id, c.id)} />
              <span>{c.text}</span>
            </label>
            <button class="iconbtn" onClick={() => actions.removeChecklistItem(trip.id, c.id)} aria-label={`Delete "${c.text}"`}><Icon name="trash" /></button>
          </div>
        ))}
      </div>
      <form onSubmit={add} class="copybox" style={{ marginTop: "8px" }}>
        <div class="field" style={{ flex: 1, margin: 0 }}>
          <label for="new-item" class="sr">Add a checklist item</label>
          <input id="new-item" value={text} onInput={e => setText((e.target as HTMLInputElement).value)} placeholder="Add an item, e.g. Book Lot P5" maxLength={200} />
        </div>
        <button class="secondary" type="submit" disabled={!text.trim()}><Icon name="plus" />Add</button>
      </form>

      {canada || parks ? <h3>For this route</h3> : null}
      <div class="grid">
        {canada ? <Cell icon="alert" k="Border" v="No firewood into Canada. Declare all food. Run the fridge low and restock after you cross." /> : null}
        {canada ? <Cell icon="alert" k="BC tires" v="Winter tires or chains are required on most BC highways Oct 1–Apr 30, with 3.5 mm tread minimum." /> : null}
        {parks ? <Cell icon="link" k="National park pass" v="You need a Parks Canada pass to stop anywhere in Banff or Jasper. The Discovery Pass covers a year." /> : null}
        {canada ? <Cell icon="map" k="Road checks" v="DriveBC and 511 Alberta for closures and chain-ups." /> : null}
      </div>

      <details class="more">
      <summary>Finding free water<span class="count">5 tips</span></summary>
      <div class="grid">
        <Cell icon="drop" k="US truck stops" v="Most Pilot / Flying J RV lanes have potable water and a dump (about $10). Some shut the water off in winter. Use the potable tap, not the dump rinse." />
        <Cell icon="drop" k="Canadian gas stations" v="Some Husky and Petro-Canada stations have a free tap by the air hose. Most are off or frozen in winter. Ask inside." />
        <Cell icon="alert" k="Winter trick" v="Ask the tourist info office. Staff will often call around to find a station with a year-round tap." />
        <Cell icon="link" k="Apps that map taps" v="iOverlander, AllStays, Sanidumps.com and the Pilot app (RV amenities by station)." />
        <Cell icon="drop" k="Carry jugs" v="Outdoor taps freeze. Two 5-gallon jugs let you fill indoors. Bring a short hose and an inline filter." />
      </div>
      </details>

      <details class="more">
      <summary>Sleeping in town</summary>
      <p style={{ margin: "8px 2px 0" }}>Many ski towns ban sleeping on residential streets, and plows tow anything left there overnight. Rest areas, casinos, rec sites and the resort lots that allow it are the safer free bets.</p>
      </details>
      <p class="small">Checklist ticks save on this phone only. App version {__APP_VERSION__}.</p>
    </div>
  );
}
