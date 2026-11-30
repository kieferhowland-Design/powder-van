import { useEffect, useState } from "preact/hooks";
import { SEED_TRIP } from "../data/seedTrip";
import { storage } from "./storage";
import type { ChecklistItem, Place, Stop, StopDetails, Trip, Units } from "./types";
import { newId, slug } from "./ids";

const K = { trips: "pv2.trips", active: "pv2.active", units: "pv2.units", theme: "pv2.theme", scope: "pv2.scope", migrated: "pv2.migrated" };

export type ThemePref = "system" | "light" | "dark";
/** Which list the Powder tab ranks: every ski area in North America, or just this trip. */
export type Scope = "na" | "trip";

export interface State {
  trips: Trip[];
  activeId: string;
  units: Units;
  theme: ThemePref;
  scope: Scope;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Brings over what the first version stored: units and booking-checklist ticks. */
function migrateV1(trip: Trip): Trip {
  if (storage.get(K.migrated, false)) return trip;
  const checks = storage.get<Record<string, boolean>>("pv.checks", {});
  trip.checklist = trip.checklist.map((c, i) => ({ ...c, done: !!checks[i] }));
  storage.set(K.migrated, true);
  return trip;
}

/** The sample route used to be called "Winter Van Route"; the app now works for any vehicle. */
const renameSample = (t: Trip): Trip => (t.name.startsWith("Winter Van Route") ? { ...t, name: t.name.replace("Winter Van Route", "Winter Route") } : t);

function load(): State {
  let trips = storage.get<Trip[] | null>(K.trips, null);
  if (Array.isArray(trips)) trips = trips.map(renameSample);
  if (!Array.isArray(trips) || !trips.length) trips = [migrateV1(clone(SEED_TRIP))];
  const activeId = storage.get<string>(K.active, trips[0].id);
  const legacyUnit = storage.get<string | null>("pv.unit", null);
  const units = storage.get<Units>(K.units, legacyUnit === "cm" ? "metric" : "imperial");
  const theme = storage.get<ThemePref>(K.theme, "system");
  const scope = storage.get<Scope>(K.scope, "na");
  return { trips, activeId: trips.some(t => t.id === activeId) ? activeId : trips[0].id, units, theme, scope };
}

let state: State = load();
const listeners = new Set<() => void>();

function commit(next: State) {
  state = next;
  storage.set(K.trips, state.trips);
  storage.set(K.active, state.activeId);
  storage.set(K.units, state.units);
  storage.set(K.theme, state.theme);
  storage.set(K.scope, state.scope);
  listeners.forEach(l => l());
}

export const getState = () => state;
export function useAppState(): State {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force(n => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return state;
}

export const activeTrip = (s: State = state) => s.trips.find(t => t.id === s.activeId) ?? s.trips[0];

const touch = (t: Trip): Trip => ({ ...t, updatedAt: new Date().toISOString() });
function updateTrip(id: string, fn: (t: Trip) => Trip) {
  commit({ ...state, trips: state.trips.map(t => (t.id === id ? touch(fn(t)) : t)) });
}

/** Ids only need to be unique inside one trip. */
function uniqueId(base: string, taken: Set<string>) {
  let id = slug(base), n = 2;
  while (taken.has(id)) id = `${slug(base)}-${n++}`;
  return id;
}
const idsOf = (t: Trip) => new Set([...t.stops.map(s => s.id), ...t.watch.map(w => w.id)]);

export const actions = {
  setUnits(units: Units) { commit({ ...state, units }); },
  setTheme(theme: ThemePref) { commit({ ...state, theme }); },
  setScope(scope: Scope) { commit({ ...state, scope }); },
  setActive(id: string) { if (state.trips.some(t => t.id === id)) commit({ ...state, activeId: id }); },

  createTrip(name: string): string {
    const trip: Trip = { id: newId("t-"), name: name.trim() || "New trip", stops: [], watch: [], checklist: [], updatedAt: new Date().toISOString() };
    commit({ ...state, trips: [...state.trips, trip], activeId: trip.id });
    return trip.id;
  },
  /** Adds a trip from a share link or file as a separate copy. */
  importTrip(trip: Trip): string {
    const copy: Trip = { ...clone(trip), id: newId("t-"), updatedAt: new Date().toISOString() };
    if (state.trips.some(t => t.name === copy.name)) copy.name = `${copy.name} (shared)`;
    commit({ ...state, trips: [...state.trips, copy], activeId: copy.id });
    return copy.id;
  },
  duplicateTrip(id: string) {
    const src = state.trips.find(t => t.id === id); if (!src) return;
    const copy: Trip = { ...clone(src), id: newId("t-"), name: `${src.name} copy`, updatedAt: new Date().toISOString() };
    commit({ ...state, trips: [...state.trips, copy], activeId: copy.id });
  },
  renameTrip(id: string, name: string) { updateTrip(id, t => ({ ...t, name: name.trim() || t.name })); },
  deleteTrip(id: string) {
    let trips = state.trips.filter(t => t.id !== id);
    if (!trips.length) trips = [clone(SEED_TRIP)];
    commit({ ...state, trips, activeId: state.activeId === id ? trips[0].id : state.activeId });
  },
  restoreSample() {
    const seed = { ...clone(SEED_TRIP), id: newId("t-") };
    commit({ ...state, trips: [...state.trips, seed], activeId: seed.id });
  },

  addStop(tripId: string, place: Place, details?: StopDetails) {
    updateTrip(tripId, t => ({ ...t, stops: [...t.stops, { ...place, id: uniqueId(place.id || place.name, idsOf(t)), details }] }));
  },
  addWatch(tripId: string, place: Place) {
    updateTrip(tripId, t => ({ ...t, watch: [...t.watch, { ...place, id: uniqueId(place.id || place.name, idsOf(t)) }] }));
  },
  removePlace(tripId: string, placeId: string) {
    updateTrip(tripId, t => ({ ...t, stops: t.stops.filter(s => s.id !== placeId), watch: t.watch.filter(w => w.id !== placeId) }));
  },
  moveStop(tripId: string, placeId: string, delta: -1 | 1) {
    updateTrip(tripId, t => {
      const i = t.stops.findIndex(s => s.id === placeId), j = i + delta;
      if (i < 0 || j < 0 || j >= t.stops.length) return t;
      const stops = t.stops.slice(); [stops[i], stops[j]] = [stops[j], stops[i]];
      return { ...t, stops };
    });
  },
  /** Moves a place between the route and the forecast-only list, keeping its details. */
  toggleWatch(tripId: string, placeId: string) {
    updateTrip(tripId, t => {
      const s = t.stops.find(x => x.id === placeId);
      if (s) { const { details: _d, ...place } = s; return { ...t, stops: t.stops.filter(x => x !== s), watch: [...t.watch, place] }; }
      const w = t.watch.find(x => x.id === placeId);
      if (w) return { ...t, watch: t.watch.filter(x => x !== w), stops: [...t.stops, { ...w }] };
      return t;
    });
  },
  updateStop(tripId: string, stopId: string, patch: Partial<Stop>) {
    updateTrip(tripId, t => ({ ...t, stops: t.stops.map(s => (s.id === stopId ? { ...s, ...patch } : s)) }));
  },

  setChecklist(tripId: string, checklist: ChecklistItem[]) { updateTrip(tripId, t => ({ ...t, checklist })); },
  addChecklistItem(tripId: string, text: string) {
    if (!text.trim()) return;
    updateTrip(tripId, t => ({ ...t, checklist: [...t.checklist, { id: newId("c-"), text: text.trim(), done: false }] }));
  },
  toggleChecklistItem(tripId: string, itemId: string) {
    updateTrip(tripId, t => ({ ...t, checklist: t.checklist.map(c => (c.id === itemId ? { ...c, done: !c.done } : c)) }));
  },
  removeChecklistItem(tripId: string, itemId: string) {
    updateTrip(tripId, t => ({ ...t, checklist: t.checklist.filter(c => c.id !== itemId) }));
  },
};

/** For tests. */
export function __resetStore() { state = load(); }
