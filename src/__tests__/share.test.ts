import { describe, expect, it } from "vitest";
import { SEED_TRIP } from "../data/seedTrip";
import { decodeTrip, encodeTrip, isImportHash } from "../lib/share";
import { cleanTrip } from "../lib/validate";

describe("share links", () => {
  it("round-trips a full trip and drops checklist ticks", async () => {
    const trip = { ...SEED_TRIP, checklist: SEED_TRIP.checklist.map((c, i) => ({ ...c, done: i === 0 })) };
    const hash = await encodeTrip(trip);
    expect(isImportHash(`#${hash}`)).toBe(true);
    expect(hash.length).toBeLessThan(8000);
    const back = (await decodeTrip(`#${hash}`))!;
    expect(back.name).toBe(trip.name);
    expect(back.stops).toHaveLength(9);
    expect(back.stops[3].details?.sleep.name).toBe(trip.stops[3].details?.sleep.name);
    expect(back.watch[0].name).toBe("Steamboat");
    expect(back.checklist.every(c => !c.done)).toBe(true);
  });

  it("returns null for damaged links", async () => {
    expect(await decodeTrip("#import=not-real-data")).toBeNull();
    expect(await decodeTrip("#powder")).toBeNull();
  });
});

describe("cleanTrip", () => {
  it("drops malformed places and unknown fields", () => {
    const t = cleanTrip({
      name: "X", evil: "<script>",
      stops: [{ id: "a", name: "A", region: "", lat: 40, lon: -110, elev: 2000, extra: 1 }, { name: "no coords" }, { id: "b", name: "B", lat: 999, lon: 0, elev: 0 }],
      watch: [],
    })!;
    expect(t.stops).toHaveLength(1);
    expect((t.stops[0] as unknown as Record<string, unknown>).extra).toBeUndefined();
    expect((t as unknown as Record<string, unknown>).evil).toBeUndefined();
  });

  it("keeps only https source links and known tags", () => {
    const t = cleanTrip({ name: "X", watch: [], stops: [{ id: "a", name: "A", lat: 40, lon: -110, elev: 2000, details: {
      status: "maybe", statusText: "", sleep: { tag: "weird", name: "Lot", details: "" }, amenities: {}, options: [], notes: [],
      sources: ["https://ok.example", "javascript:alert(1)", "http://plain.example"] } }] })!;
    const d = t.stops[0].details!;
    expect(d.status).toBe("unknown");
    expect(d.sleep.tag).toBe("rep");
    expect(d.sources).toEqual(["https://ok.example"]);
  });

  it("de-duplicates ids and rejects empty trips", () => {
    const t = cleanTrip({ stops: [{ id: "a", name: "A", lat: 1, lon: 1, elev: 1 }, { id: "a", name: "A2", lat: 2, lon: 2, elev: 1 }] })!;
    expect(new Set(t.stops.map(s => s.id)).size).toBe(2);
    expect(cleanTrip({ name: "empty", stops: [] })).toBeNull();
    expect(cleanTrip("nope")).toBeNull();
  });
});
