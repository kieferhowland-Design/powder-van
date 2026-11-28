import { useEffect, useState } from "preact/hooks";
import { installKind, onInstallChange, promptInstall, type InstallKind } from "../lib/install";
import { shareUrl } from "../lib/share";
import { actions, type State } from "../lib/store";
import type { Trip } from "../lib/types";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

/* ---------- Confirm ---------- */
export interface ConfirmReq { title: string; body: string; action: string; run: () => void }
export function ConfirmSheet({ req, onClose }: { req: ConfirmReq; onClose: () => void }) {
  return (
    <Sheet title={req.title} onClose={onClose}>
      <p style={{ marginTop: 0 }}>{req.body}</p>
      <div class="btnrow">
        <button class="secondary" onClick={onClose}>Cancel</button>
        <button class="danger" onClick={() => { req.run(); onClose(); }}>{req.action}</button>
      </div>
    </Sheet>
  );
}

/* ---------- Trips ---------- */
export function TripsSheet({ state, onClose, confirm, toast }: { state: State; onClose: () => void; confirm: (r: ConfirmReq) => void; toast: (m: string) => void }) {
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const create = (e: Event) => { e.preventDefault(); actions.createTrip(name || "New trip"); toast("Trip created"); onClose(); };
  return (
    <Sheet title="Your trips" onClose={onClose}>
      <ul class="rows">
        {state.trips.map(t => (
          <li key={t.id}>
            {renaming === t.id ? (
              <form class="row" onSubmit={e => { e.preventDefault(); actions.renameTrip(t.id, draft); setRenaming(null); }}>
                <div class="field" style={{ margin: 0 }}><label for={`rn-${t.id}`} class="sr">Trip name</label><input id={`rn-${t.id}`} value={draft} maxLength={60} onInput={e => setDraft((e.target as HTMLInputElement).value)} /></div>
                <button class="primary" type="submit">Save</button>
              </form>
            ) : (
              <div class="row">
                <button class="row-btn" onClick={() => { actions.setActive(t.id); onClose(); }} aria-current={t.id === state.activeId}>
                  <span class="t">{t.name}{t.id === state.activeId ? <span class="badge">Open</span> : null}</span><br />
                  <span class="s">{t.stops.length} stops{t.watch.length ? ` · ${t.watch.length} forecast-only` : ""}</span>
                </button>
                <div class="row-ctl">
                  <button class="iconbtn" onClick={() => { setRenaming(t.id); setDraft(t.name); }} aria-label={`Rename ${t.name}`}><Icon name="plan" /></button>
                  <button class="iconbtn" onClick={() => { actions.duplicateTrip(t.id); toast("Trip copied"); }} aria-label={`Copy ${t.name}`}><Icon name="copy" /></button>
                  <button class="iconbtn" onClick={() => confirm({ title: `Delete ${t.name}?`, body: "Its stops, notes and checklist will be deleted from this phone. Anyone you shared it with keeps their copy.", action: "Delete trip", run: () => { actions.deleteTrip(t.id); toast("Trip deleted"); } })} aria-label={`Delete ${t.name}`}><Icon name="trash" /></button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={create} style={{ marginTop: "16px" }}>
        <div class="field"><label for="new-trip">New trip</label><input id="new-trip" value={name} maxLength={60} placeholder="e.g. Utah in February" onInput={e => setName((e.target as HTMLInputElement).value)} /></div>
        <div class="btnrow" style={{ marginTop: 0 }}><button class="primary" type="submit"><Icon name="plus" />Create trip</button></div>
      </form>
      <div class="btnrow"><button class="textbtn" onClick={() => { actions.restoreSample(); toast("Sample route added"); onClose(); }}>Add the original 9-resort route as a new trip</button></div>
    </Sheet>
  );
}

/* ---------- Share ---------- */
export function ShareSheet({ trip, onClose, toast }: { trip: Trip; onClose: () => void; toast: (m: string) => void }) {
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { shareUrl(trip).then(setUrl).catch(() => setErr("This browser can't make share links. Update it and try again.")); }, [trip]);
  const canNative = typeof navigator.share === "function";
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast("Link copied"); }
    catch { (document.getElementById("share-url") as HTMLInputElement | null)?.select(); toast("Select the link and copy it"); }
  };
  const native = async () => {
    try { await navigator.share({ title: trip.name, text: `${trip.name}: my ski trip in Powder Van`, url }); }
    catch (e) { if ((e as Error).name !== "AbortError") copy(); }
  };
  return (
    <Sheet title="Share trip" onClose={onClose}>
      <p style={{ marginTop: 0 }}>Anyone with this link gets their own copy of <b>{trip.name}</b>: every stop, sleep spot, note and checklist item. Your checklist ticks stay private, and their changes won't affect yours.</p>
      {err ? <div class="notice err"><Icon name="alert" />{err}</div> : (
        <>
          <div class="field"><label for="share-url">Link</label>
            <div class="copybox"><input id="share-url" readOnly value={url || "Making link…"} onFocus={e => (e.target as HTMLInputElement).select()} /></div></div>
          <div class="btnrow">
            {canNative ? <button class="primary" onClick={native} disabled={!url}><Icon name="share" />Share…</button> : null}
            <button class={canNative ? "secondary" : "primary"} onClick={copy} disabled={!url}><Icon name="copy" />Copy link</button>
          </div>
          <p class="small">The trip travels inside the link itself. Nothing is uploaded.</p>
        </>
      )}
    </Sheet>
  );
}

/* ---------- Import (opened from a share link) ---------- */
export function ImportSheet({ trip, onClose, toast }: { trip: Trip; onClose: () => void; toast: (m: string) => void }) {
  return (
    <Sheet title="Add shared trip?" onClose={onClose}>
      <p style={{ marginTop: 0 }}>Someone shared <b>{trip.name}</b> with you: {trip.stops.length} stops{trip.watch.length ? ` and ${trip.watch.length} forecast-only places` : ""}.</p>
      <ul class="rows" style={{ marginBottom: "8px" }}>
        {trip.stops.slice(0, 12).map((s, i) => <li key={s.id}><div class="row"><div><span class="t">{i + 1}. {s.name}</span><br /><span class="s">{s.region}</span></div></div></li>)}
      </ul>
      <p class="small">It's added as a separate trip. Your trips aren't changed.</p>
      <div class="btnrow">
        <button class="secondary" onClick={onClose}>Not now</button>
        <button class="primary" onClick={() => { actions.importTrip(trip); toast(`Added ${trip.name}`); onClose(); }}><Icon name="plus" />Add trip</button>
      </div>
    </Sheet>
  );
}

/* ---------- Install ---------- */
export function useInstallKind() {
  const [k, setK] = useState<InstallKind>(() => installKind());
  useEffect(() => { const off = onInstallChange(() => setK(installKind())); return () => { off(); }; }, []);
  return k;
}

export function InstallSheet({ onClose }: { onClose: () => void }) {
  const kind = useInstallKind();
  const link = location.origin + import.meta.env.BASE_URL;
  return (
    <Sheet title="Add to home screen" onClose={onClose}>
      {kind === "installed" ? <div class="notice ok"><Icon name="yes" />Powder Van is already installed. You're using the home-screen app.</div> : null}
      {kind === "prompt" ? (
        <>
          <p style={{ marginTop: 0 }}>Install Powder Van so it opens full screen, works offline and gets its own icon.</p>
          <div class="btnrow"><button class="primary" onClick={async () => { if (await promptInstall()) onClose(); }}><Icon name="home" />Install app</button></div>
        </>
      ) : null}
      {kind === "ios-safari" ? (
        <ol class="steps">
          <li>Tap the <b>Share</b> button <Icon name="share" />: at the bottom of Safari, or in the address bar. On newer iPhones it may be under the <b>⋯</b> menu.</li>
          <li>Scroll down the list and tap <b>Add to Home Screen</b>. If it's missing, tap <b>Edit Actions</b> at the bottom and add it.</li>
          <li>Tap <b>Add</b>. Open Powder Van from its new icon.</li>
        </ol>
      ) : null}
      {kind === "ios-other" ? (
        <ol class="steps">
          <li>Tap the <b>Share</b> button <Icon name="share" /> in the address bar.</li>
          <li>Tap <b>Add to Home Screen</b>. If you don't see it, open this page in <b>Safari</b> instead.</li>
        </ol>
      ) : null}
      {kind === "android-menu" ? (
        <ol class="steps">
          <li>Open the browser menu <b>⋮</b>.</li>
          <li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li>
        </ol>
      ) : null}
      {kind === "in-app" || kind === "desktop" ? (
        <p style={{ marginTop: 0 }}>{kind === "in-app" ? "You're in a browser built into another app, which can't install web apps." : "Open this page on your phone to add it to your home screen."}</p>
      ) : null}
      {kind !== "installed" && kind !== "prompt" ? (
        <div class="notice warn" style={{ marginTop: "16px" }}>
          <Icon name="info" />
          <div>
            <b>Not seeing the option?</b> Links opened from the Claude app, Gmail, Google or social apps open in a built-in browser that can't install. Tap <b>Open in Safari</b> (the compass icon), or copy this link into Safari or Chrome:
            <div class="field" style={{ margin: "8px 0 0" }}><label for="inst-url" class="sr">App link</label><input id="inst-url" readOnly value={link} onFocus={e => (e.target as HTMLInputElement).select()} /></div>
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}
