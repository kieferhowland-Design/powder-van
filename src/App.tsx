import { useCallback, useEffect, useMemo, useState } from "preact/hooks";
import { AddPlaceSheet } from "./components/AddPlaceSheet";
import { EditStopSheet } from "./components/EditStopSheet";
import { Icon, SPRITE } from "./components/Icon";
import { PlanView } from "./components/PlanView";
import { PowderView } from "./components/PowderView";
import { PrepView } from "./components/PrepView";
import { RouteView } from "./components/RouteView";
import { ConfirmSheet, ImportSheet, InstallSheet, ShareSheet, TripsSheet, useInstallKind, type ConfirmReq } from "./components/Sheets";
import { RESORTS } from "./data/resorts";
import { SCAN_RANGE, TRIP_RANGE, placeKey } from "./lib/forecast";
import { decodeTrip, isImportHash } from "./lib/share";
import { actions, activeTrip, useAppState } from "./lib/store";
import type { Place, Trip } from "./lib/types";
import { useForecast } from "./lib/useForecast";
import { useEffectiveTheme } from "./lib/theme";

type Tab = "powder" | "route" | "plan" | "prep";
type Modal =
  | { kind: "trips" } | { kind: "share" } | { kind: "install" }
  | { kind: "add"; as: "stop" | "watch" } | { kind: "edit"; stopId: string }
  | { kind: "import"; trip: Trip } | { kind: "confirm"; req: ConfirmReq } | null;

const TABS: [Tab, string, string][] = [["powder", "flake", "Powder"], ["route", "route", "Route"], ["plan", "plan", "Plan"], ["prep", "list", "Prep"]];

/** Reads #powder, #route, #plan, #prep or #stop-<id>. */
function parseHash(h: string): { tab: Tab; stopId?: string } {
  const v = h.replace(/^#/, "");
  if (v.startsWith("stop-")) return { tab: "route", stopId: v.slice(5) };
  return { tab: (["powder", "route", "plan", "prep"] as Tab[]).includes(v as Tab) ? (v as Tab) : "powder" };
}

export function App() {
  const state = useAppState();
  const trip = activeTrip(state);
  const tripPlaces = [...trip.stops, ...trip.watch];
  const { fc, status, reload } = useForecast(tripPlaces, TRIP_RANGE, "pv2.fc2", 30 * 60 * 1000);
  // Every catalog ski area, plus trip places that aren't in the catalog, for the North America best bet.
  const naPlaces = useMemo<Place[]>(() => {
    const keys = new Set(RESORTS.map(placeKey));
    return [...RESORTS, ...tripPlaces.filter(p => !keys.has(placeKey(p)))];
  }, [tripPlaces.map(placeKey).join("|")]);
  const na = useForecast(naPlaces, SCAN_RANGE, "pv2.na", 60 * 60 * 1000);
  const install = useInstallKind();
  const theme = useEffectiveTheme(state.theme);

  const initial = parseHash(location.hash);
  const [tab, setTabState] = useState<Tab>(initial.tab);
  const [stopIndex, setStopIndex] = useState(() => (initial.stopId ? trip.stops.findIndex(s => s.id === initial.stopId) : -1));
  const [modal, setModal] = useState<Modal>(null);
  const [toastMsg, setToastMsg] = useState("");

  const toast = useCallback((m: string) => { setToastMsg(m); window.setTimeout(() => setToastMsg(t => (t === m ? "" : t)), 2600); }, []);
  const confirm = (title: string, body: string, action: string, run: () => void) => setModal({ kind: "confirm", req: { title, body, action, run } });

  // Keep the address in sync so a reload or a shared screenshot lands on the same view.
  useEffect(() => {
    const h = tab === "route" && stopIndex >= 0 && trip.stops[stopIndex] ? `stop-${trip.stops[stopIndex].id}` : tab;
    if (!isImportHash(location.hash) && location.hash !== `#${h}`) history.replaceState(null, "", `#${h}`);
  }, [tab, stopIndex, trip]);

  // Share links: #import=...
  useEffect(() => {
    const check = async () => {
      if (!isImportHash(location.hash)) {
        const p = parseHash(location.hash);
        setTabState(p.tab);
        if (p.stopId) setStopIndex(activeTrip().stops.findIndex(s => s.id === p.stopId));
        return;
      }
      const shared = await decodeTrip(location.hash);
      history.replaceState(null, "", "#powder");
      if (shared) setModal({ kind: "import", trip: shared });
      else toast("That share link is damaged or incomplete.");
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  // A stop removed or a trip switched can leave the index out of range.
  useEffect(() => { if (stopIndex >= trip.stops.length) setStopIndex(trip.stops.length - 1); }, [trip.stops.length, trip.id]);

  const setTab = (t: Tab) => { setTabState(t); };
  const openStop = (id: string) => { setStopIndex(trip.stops.findIndex(s => s.id === id)); setTabState("route"); };
  const editStop = (id: string) => setModal({ kind: "edit", stopId: id });
  const close = () => setModal(null);
  const editing = modal?.kind === "edit" ? trip.stops.find(s => s.id === modal.stopId) : undefined;

  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: SPRITE }} />
      <div class="app">
        <header>
          <button class="hdr-trip" onClick={() => setModal({ kind: "trips" })} aria-label={`Trip: ${trip.name}. Switch trips`}>
            <h1>untracked<span>.</span></h1>
            <small>{trip.name}<Icon name="caret" /></small>
          </button>
          <div class="hdr-actions">
            {install !== "installed" ? <button class="iconbtn" onClick={() => setModal({ kind: "install" })} aria-label="Add to home screen"><Icon name="home" /></button> : null}
            <button class="iconbtn" onClick={() => actions.setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}><Icon name={theme === "dark" ? "sun" : "moon"} /></button>
            <button class="unit" onClick={() => actions.setUnits(state.units === "imperial" ? "metric" : "imperial")} aria-label={`Units: ${state.units === "imperial" ? "inches and Fahrenheit" : "centimeters and Celsius"}. Switch`}>
              <b class={state.units === "imperial" ? "on" : ""}>IN</b><b class={state.units === "metric" ? "on" : ""}>CM</b>
            </button>
          </div>
        </header>

        <div class="views">
          <section class="view" role="tabpanel" id="v-powder" aria-labelledby="t-powder" hidden={tab !== "powder"}>
            <div class="scroll"><PowderView trip={trip} units={state.units} scope={state.scope} fc={fc} status={status} reload={() => { reload(); na.reload(); }} naPlaces={naPlaces} naFc={na.fc} naStatus={na.status} openStop={openStop} goPlan={() => setTab("plan")} toast={toast} /></div>
          </section>
          <section class="view" role="tabpanel" id="v-route" aria-labelledby="t-route" hidden={tab !== "route"}>
            {tab === "route" ? <RouteView trip={trip} units={state.units} fc={fc} index={stopIndex} setIndex={setStopIndex} editStop={editStop} goPlan={() => setTab("plan")} /> : null}
          </section>
          <section class="view" role="tabpanel" id="v-plan" aria-labelledby="t-plan" hidden={tab !== "plan"}>
            <div class="scroll"><PlanView trip={trip} units={state.units} openAdd={as => setModal({ kind: "add", as })} editStop={editStop} openStop={openStop}
              share={() => setModal({ kind: "share" })} openTrips={() => setModal({ kind: "trips" })} confirm={confirm} /></div>
          </section>
          <section class="view" role="tabpanel" id="v-prep" aria-labelledby="t-prep" hidden={tab !== "prep"}>
            <div class="scroll"><PrepView trip={trip} /></div>
          </section>
        </div>

        <nav class="tabs" role="tablist" aria-label="Sections">
          {TABS.map(([t, icon, label]) => (
            <button key={t} id={`t-${t}`} role="tab" aria-selected={tab === t} aria-controls={`v-${t}`} onClick={() => setTab(t)}><Icon name={icon} /><span>{label}</span></button>
          ))}
        </nav>
      </div>

      {modal?.kind === "trips" ? <TripsSheet state={state} onClose={close} toast={toast} confirm={req => setModal({ kind: "confirm", req })} /> : null}
      {modal?.kind === "share" ? <ShareSheet trip={trip} onClose={close} toast={toast} /> : null}
      {modal?.kind === "install" ? <InstallSheet onClose={close} /> : null}
      {modal?.kind === "import" ? <ImportSheet trip={modal.trip} onClose={close} toast={toast} /> : null}
      {modal?.kind === "confirm" ? <ConfirmSheet req={modal.req} onClose={close} /> : null}
      {modal?.kind === "add" ? (
        <AddPlaceSheet trip={trip} units={state.units} as={modal.as} onClose={close}
          onPick={p => {
            if (modal.as === "stop") { actions.addStop(trip.id, p); toast(`Added ${p.name}. Tap it to add sleep spots.`); }
            else { actions.addWatch(trip.id, p); toast(`Watching ${p.name}`); }
            close();
          }} />
      ) : null}
      {editing ? <EditStopSheet trip={trip} stop={editing} onClose={close} toast={toast} confirm={confirm} /> : null}
      {toastMsg ? <div class="toast" role="status">{toastMsg}</div> : null}
    </>
  );
}
