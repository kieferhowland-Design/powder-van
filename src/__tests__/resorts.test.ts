import { describe, expect, it } from "vitest";
import { RESORTS, searchResorts } from "../data/resorts";

describe("resort catalog", () => {
  it("has unique ids and plausible coordinates", () => {
    expect(new Set(RESORTS.map(r => r.id)).size).toBe(RESORTS.length);
    for (const r of RESORTS) {
      expect(r.lat).toBeGreaterThan(30); expect(r.lat).toBeLessThan(62);
      expect(r.lon).toBeGreaterThan(-150); expect(r.lon).toBeLessThan(-55);
      expect(r.elev).toBeGreaterThan(200); expect(r.elev).toBeLessThan(3700);
    }
  });
  it("finds by prefix, word and region, ignoring accents and case", () => {
    expect(searchResorts("alta")[0].name).toBe("Alta");
    expect(searchResorts("hole")[0].name).toBe("Jackson Hole");
    expect(searchResorts("mont-sainte")[0].name).toBe("Mont-Sainte-Anne");
    expect(searchResorts("vermont").length).toBeGreaterThan(3);
    expect(searchResorts("")).toEqual([]);
  });
});
