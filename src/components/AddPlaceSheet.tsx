import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { searchResorts } from "../data/resorts";
import { elevation } from "../lib/forecast";
import { searchPlaces } from "../lib/geocode";
import type { Place, Trip, Units } from "../lib/types";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

interface Props { trip: Trip; units: Units; as: "stop" | "watch"; onPick: (p: Place) => void; onClose: () => void }

/** Search the resort list first; fall back to any named place, then let the person set the elevation. */
export function AddPlaceSheet({ trip, units, as, onPick, onClose }: Props) {
  const [q, setQ] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [picked, setPicked] = useState<Place | null>(null);
  const [elevText, setElevText] = useState("");
  const ctl = useRef<AbortController | null>(null);
  const taken = new Set([...trip.stops, ...trip.watch].map(p => `${p.lat},${p.lon}`));
  const resorts = useMemo(() => searchResorts(q), [q]);

  useEffect(() => {
    setErr(""); setPlaces([]);
    if (q.trim().length < 3) return;
    const t = setTimeout(async () => {
      ctl.current?.abort(); const c = new AbortController(); ctl.current = c;
      setBusy(true);
      try { const r = await searchPlaces(q, c.signal); if (!c.signal.aborted) setPlaces(r); }
      catch (e) { if (!c.signal.aborted) setErr((e as Error).name === "AbortError" ? "" : "Place search needs a connection. Resorts in the list still work offline."); }
      finally { if (!c.signal.aborted) setBusy(false); }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const choose = (p: Place) => { setPicked(p); setElevText(String(units === "imperial" ? Math.round(p.elev * 3.281) : p.elev)); };
  const confirm = () => {
    if (!picked) return;
    const v = parseFloat(elevText);
    const m = isFinite(v) ? Math.round(units === "imperial" ? v / 3.281 : v) : picked.elev;
    onPick({ ...picked, elev: Math.max(0, Math.min(6000, m)) });
  };
  const label = as === "stop" ? "Add stop" : "Add forecast-only place";

  if (picked) {
    return (
      <Sheet title={label} onClose={onClose}>
        <p style={{ marginTop: 0 }}><b>{picked.name}</b>{picked.region ? `, ${picked.region}` : ""}</p>
        <div class="field">
          <label for="elev">Forecast elevation ({units === "imperial" ? "ft" : "m"})</label>
          <input id="elev" inputMode="numeric" value={elevText} onInput={e => setElevText((e.target as HTMLInputElement).value)} />
          <span class="hint">Use mid-mountain, halfway between base and summit. Snow totals change a lot with height.</span>
        </div>
        <div class="btnrow">
          <button class="secondary" onClick={() => setPicked(null)}>Back</button>
          <button class="primary" onClick={confirm}><Icon name="plus" />{label}</button>
        </div>
      </Sheet>
    );
  }

  const row = (p: Place, key: string, fromList: boolean) => {
    const dup = taken.has(`${p.lat},${p.lon}`);
    return (
      <li key={key}>
        <button class="row-btn" onClick={() => (fromList ? onPick(p) : choose(p))} disabled={dup}>
          <div class="row"><div><span class="t">{p.name}</span><br /><span class="s">{p.region} · {elevation(p.elev, units)}{fromList ? " mid-mountain" : " (town)"}{dup ? " · already in trip" : ""}</span></div><Icon name="plus" /></div>
        </button>
      </li>
    );
  };

  return (
    <Sheet title={label} onClose={onClose}>
      <div class="field search">
        <label for="place-q" class="sr">Search resorts and places</label>
        <Icon name="search" />
        <input id="place-q" type="search" autoComplete="off" placeholder="Resort or town, e.g. Alta" value={q} onInput={e => setQ((e.target as HTMLInputElement).value)} />
      </div>
      {resorts.length ? <><h3 style={{ marginTop: "8px" }}>Ski areas</h3><ul class="rows">{resorts.map(p => row(p, `r-${p.id}`, true))}</ul></> : null}
      {q.trim().length >= 3 ? (
        <>
          <h3>Other places {busy ? <span class="spinner" aria-label="Searching" /> : null}</h3>
          {err ? <div class="notice warn"><Icon name="info" />{err}</div> : null}
          {places.length ? <ul class="rows">{places.map((p, i) => row(p, `g-${i}`, false))}</ul> : !busy && !err ? <div class="empty">No other matches in North America.</div> : null}
        </>
      ) : !q ? <p class="small">Start typing a ski area, or any town to forecast a spot that isn't in the list.</p> : null}
    </Sheet>
  );
}
