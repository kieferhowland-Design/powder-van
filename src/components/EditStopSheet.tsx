import { useRef, useState } from "preact/hooks";
import { ResearchError, researchAvailable, researchStop } from "../lib/research";
import { actions } from "../lib/store";
import type { ResortStatus, SleepOption, SpotTag, Stop, StopDetails, Trip } from "../lib/types";
import { Icon } from "./Icon";
import { TAG_LABEL } from "./RouteView";
import { Sheet } from "./Sheet";

const blank = (): StopDetails => ({
  status: "unknown", statusText: "",
  sleep: { tag: "rep", name: "", details: "" },
  amenities: { power: "", water: "", shower: "", generator: "", dump: "", gym: "" },
  options: [], notes: [], source: "manual",
});

interface Props { trip: Trip; stop: Stop; onClose: () => void; toast: (m: string) => void; confirm: (title: string, body: string, action: string, run: () => void) => void }

export function EditStopSheet({ trip, stop, onClose, toast, confirm }: Props) {
  const [d, setD] = useState<StopDetails>(() => JSON.parse(JSON.stringify(stop.details ?? blank())));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ctl = useRef<AbortController | null>(null);

  const set = <K extends keyof StopDetails>(k: K, v: StopDetails[K]) => setD(x => ({ ...x, [k]: v }));
  const setSleep = (patch: Partial<StopDetails["sleep"]>) => setD(x => ({ ...x, sleep: { ...x.sleep, ...patch } }));
  const setAm = (k: keyof StopDetails["amenities"], v: string) => setD(x => ({ ...x, amenities: { ...x.amenities, [k]: v } }));
  const setOpt = (i: number, patch: Partial<SleepOption>) => setD(x => ({ ...x, options: x.options.map((o, j) => (j === i ? { ...o, ...patch } : o)) }));
  const val = (e: Event) => (e.target as HTMLInputElement).value;

  const research = async () => {
    setErr(""); setBusy(true);
    const c = new AbortController(); ctl.current = c;
    try {
      const r = await researchStop(stop, c.signal);
      setD(r);
      toast("Research done. Review it, then save.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setErr(e instanceof ResearchError ? e.message : "Research failed. Try again.");
    } finally { setBusy(false); }
  };

  const save = () => {
    const hasAny = d.sleep.name.trim() || d.notes.some(Boolean) || d.options.length || Object.values(d.amenities).some(Boolean);
    const clean: StopDetails = {
      ...d,
      sleep: { ...d.sleep, name: d.sleep.name.trim() || "Not decided" },
      options: d.options.filter(o => o.name.trim()),
      notes: d.notes.map(n => n.trim()).filter(Boolean),
    };
    actions.updateStop(trip.id, stop.id, { details: hasAny ? clean : undefined });
    toast("Saved");
    onClose();
  };

  return (
    <Sheet title={stop.name} onClose={() => { ctl.current?.abort(); onClose(); }}>
      {researchAvailable() ? (
        <div class="notice" style={{ marginBottom: "16px" }}>
          <Icon name="spark" />
          <div style={{ flex: 1 }}>
            <b>Research with Claude</b><br />Searches the web for legal overnight parking, water, showers and dumps near {stop.name}. Takes about a minute. Results replace the fields below until you save.
            <div class="btnrow" style={{ marginTop: "8px" }}>
              {busy
                ? <button class="secondary" onClick={() => ctl.current?.abort()}><span class="spinner" />Researching… Cancel</button>
                : <button class="primary" onClick={research}><Icon name="spark" />{stop.details ? "Research again" : "Research this stop"}</button>}
            </div>
          </div>
        </div>
      ) : null}
      {err ? <div class="notice err" role="alert" style={{ marginBottom: "16px" }}><Icon name="alert" />{err}</div> : null}

      <h3 style={{ marginTop: 0 }}>Sleeping at the resort</h3>
      <div class="field">
        <span class="lbl" id="st-l">Overnight at the resort</span>
        <div class="chips" role="group" aria-labelledby="st-l">
          {(["yes", "no", "call", "unknown"] as ResortStatus[]).map(s => (
            <button key={s} class="chip" aria-pressed={d.status === s} onClick={() => set("status", s)}>{{ yes: "Allowed", no: "Not allowed", call: "Call first", unknown: "Unknown" }[s]}</button>
          ))}
        </div>
      </div>
      <div class="field"><label for="st-t">Short note</label><input id="st-t" value={d.statusText} maxLength={200} onInput={e => set("statusText", val(e))} placeholder="e.g. Lower lot, permit after 3 pm" /></div>

      <h3>Best place to sleep</h3>
      <div class="field"><label for="sl-n">Name</label><input id="sl-n" value={d.sleep.name} maxLength={120} onInput={e => setSleep({ name: val(e) })} /></div>
      <div class="field">
        <span class="lbl" id="sl-tag">Legal status</span>
        <div class="chips" role="group" aria-labelledby="sl-tag">
          {(Object.keys(TAG_LABEL) as SpotTag[]).map(t => <button key={t} class="chip" aria-pressed={d.sleep.tag === t} onClick={() => setSleep({ tag: t })}>{TAG_LABEL[t]}</button>)}
        </div>
      </div>
      <div class="field"><label for="sl-d">Details</label><textarea id="sl-d" value={d.sleep.details} maxLength={600} onInput={e => setSleep({ details: val(e) })} placeholder="Price, how to register, drive time to the lifts" /></div>
      <div class="two">
        <div class="field"><label for="sl-m">Map search</label><input id="sl-m" value={d.sleep.mapQuery ?? ""} maxLength={160} onInput={e => setSleep({ mapQuery: val(e) || undefined })} placeholder="Name and town" /></div>
        <div class="field"><label for="sl-p">Phone</label><input id="sl-p" type="tel" value={d.sleep.phone ?? ""} maxLength={30} onInput={e => setSleep({ phone: val(e) || undefined })} /></div>
      </div>

      <h3>Amenities</h3>
      <div class="two">
        {([["power", "Power"], ["water", "Water"], ["shower", "Showers"], ["generator", "Generator"], ["dump", "Dump"], ["gym", "Gym"]] as const).map(([k, l]) => (
          <div class="field" key={k}><label for={`am-${k}`}>{l}</label><input id={`am-${k}`} value={d.amenities[k]} maxLength={200} onInput={e => setAm(k, val(e))} /></div>
        ))}
      </div>

      <div class="section-hd"><h3>Other spots</h3><button class="textbtn" onClick={() => set("options", [...d.options, { tag: "rep", name: "", details: "" }])}><Icon name="plus" />Add spot</button></div>
      {d.options.map((o, i) => (
        <div key={i} class="cell" style={{ marginBottom: "8px" }}>
          <div class="field"><label for={`op-n-${i}`}>Name</label><input id={`op-n-${i}`} value={o.name} maxLength={120} onInput={e => setOpt(i, { name: val(e) })} /></div>
          <div class="chips" style={{ marginBottom: "8px" }}>{(Object.keys(TAG_LABEL) as SpotTag[]).map(t => <button key={t} class="chip" aria-pressed={o.tag === t} onClick={() => setOpt(i, { tag: t })}>{TAG_LABEL[t]}</button>)}</div>
          <div class="field"><label for={`op-d-${i}`}>Details</label><textarea id={`op-d-${i}`} value={o.details} maxLength={600} onInput={e => setOpt(i, { details: val(e) })} /></div>
          <div class="field"><label for={`op-m-${i}`}>Map search</label><input id={`op-m-${i}`} value={o.mapQuery ?? ""} maxLength={160} onInput={e => setOpt(i, { mapQuery: val(e) || undefined })} /></div>
          <button class="textbtn" style={{ color: "var(--no)" }} onClick={() => set("options", d.options.filter((_, j) => j !== i))}><Icon name="trash" />Remove spot</button>
        </div>
      ))}

      <h3>Heads up</h3>
      <div class="field"><label for="notes">One note per line</label>
        <textarea id="notes" value={d.notes.join("\n")} onInput={e => set("notes", val(e).split("\n").slice(0, 12))} placeholder="Pass closures, quiet hours, cell service…" /></div>

      <div class="btnrow">
        <button class="primary" onClick={save} disabled={busy}>Save stop</button>
      </div>
      <div class="btnrow">
        <button class="secondary" onClick={() => { actions.toggleWatch(trip.id, stop.id); toast(`${stop.name} moved to forecast only`); onClose(); }}><Icon name="eye" />Forecast only</button>
        <button class="danger" onClick={() => confirm(`Remove ${stop.name}?`, "Its sleep spots and notes will be deleted from this trip.", "Remove stop", () => { actions.removePlace(trip.id, stop.id); onClose(); })}><Icon name="trash" />Remove stop</button>
      </div>
    </Sheet>
  );
}
