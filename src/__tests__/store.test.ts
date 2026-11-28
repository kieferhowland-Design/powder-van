import { beforeEach, describe, expect, it } from "vitest";
import { __resetStore, actions, activeTrip, getState } from "../lib/store";

beforeEach(() => { localStorage.clear(); __resetStore(); });

describe("store", () => {
  it("starts with the sample route", () => {
    expect(activeTrip().stops).toHaveLength(9);
    expect(activeTrip().watch.map(w => w.name)).toEqual(["Steamboat"]);
  });

  it("migrates v1 checklist ticks and units", () => {
    localStorage.clear();
    localStorage.setItem("pv.checks", JSON.stringify({ 0: true, 2: true }));
    localStorage.setItem("pv.unit", JSON.stringify("cm"));
    __resetStore();
    expect(activeTrip().checklist.filter(c => c.done).map(c => c.id)).toEqual(["c0", "c2"]);
    expect(getState().units).toBe("metric");
  });

  it("adds, reorders, moves to watch and removes stops", () => {
    const id = activeTrip().id;
    actions.addStop(id, { id: "alta", name: "Alta", region: "Utah", lat: 40.588, lon: -111.638, elev: 2950 });
    expect(activeTrip().stops.at(-1)!.id).toBe("alta");
    actions.moveStop(id, "alta", -1);
    expect(activeTrip().stops.at(-2)!.id).toBe("alta");
    actions.toggleWatch(id, "alta");
    expect(activeTrip().watch.some(w => w.id === "alta")).toBe(true);
    actions.removePlace(id, "alta");
    expect([...activeTrip().stops, ...activeTrip().watch].some(p => p.id === "alta")).toBe(false);
  });

  it("gives duplicate places unique ids", () => {
    const id = activeTrip().id;
    const p = { id: "jackson", name: "Jackson Hole", region: "", lat: 43.6, lon: -110.8, elev: 2500 };
    actions.addStop(id, p);
    const ids = activeTrip().stops.map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("creates, imports, persists and deletes trips", () => {
    const first = activeTrip().id;
    actions.createTrip("Utah");
    expect(activeTrip().name).toBe("Utah");
    actions.importTrip({ ...activeTrip(), name: "Utah" });
    expect(activeTrip().name).toBe("Utah (shared)");
    __resetStore();
    expect(getState().trips).toHaveLength(3);
    actions.deleteTrip(first);
    expect(getState().trips.some(t => t.id === first)).toBe(false);
  });

  it("never leaves you with zero trips", () => {
    for (const t of getState().trips) actions.deleteTrip(t.id);
    expect(getState().trips).toHaveLength(1);
  });
});

describe("sample route rename", () => {
  it("renames the old 'Winter Van Route' sample, keeping a (shared) suffix", () => {
    localStorage.clear();
    localStorage.setItem("pv2.trips", JSON.stringify([
      { id: "a", name: "Winter Van Route", stops: [], watch: [], checklist: [], updatedAt: "" },
      { id: "b", name: "Winter Van Route (shared)", stops: [], watch: [], checklist: [], updatedAt: "" },
      { id: "c", name: "My Van Trip", stops: [], watch: [], checklist: [], updatedAt: "" },
    ]));
    __resetStore();
    expect(getState().trips.map(t => t.name)).toEqual(["Winter Route", "Winter Route (shared)", "My Van Trip"]);
  });
});
