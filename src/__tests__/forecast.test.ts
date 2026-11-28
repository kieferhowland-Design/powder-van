import { describe, expect, it } from "vitest";
import { flagFor, parseForecast, placeKey, rank, snow, stats, temp, wind } from "../lib/forecast";
import type { Place } from "../lib/types";

const P = (id: string, lat: number): Place => ({ id, name: id, region: "", lat, lon: -110, elev: 2500 });
const day = (snowfall: number[]) => ({ daily: {
  time: snowfall.map((_, i) => `2026-11-${26 + i}`),
  snowfall_sum: snowfall, temperature_2m_max: snowfall.map(() => -2), temperature_2m_min: snowfall.map(() => -12), wind_speed_10m_max: snowfall.map(() => 30),
} });

describe("forecast", () => {
  it("parses a multi-location response keyed by place", () => {
    const a = P("a", 43), b = P("b", 44);
    const fc = parseForecast([day([1, 2, 3, 4, 5, 0, 0, 0, 0]), day([0, 0, 10, 10, 10, 0, 0, 0, 0])], [a, b], 1000);
    expect(fc.fetchedAt).toBe(1000);
    expect(fc.byKey[placeKey(b)].snow[2]).toBe(10);
  });

  it("accepts a single-object response for one place", () => {
    const fc = parseForecast(day([0, 0, 1, 1, 1, 0, 0, 0, 0]), [P("a", 43)]);
    expect(Object.keys(fc.byKey)).toHaveLength(1);
  });

  it("treats missing values as zero and rejects mismatched responses", () => {
    const fc = parseForecast({ daily: { ...day([0]).daily, time: ["x", "y", "z", "w", "v"], snowfall_sum: [null, 1, null, 2, 3] } }, [P("a", 43)]);
    expect(fc.byKey[placeKey(P("a", 43))].snow).toEqual([0, 1, 0, 2, 3]);
    expect(() => parseForecast([day([1])], [P("a", 1), P("b", 2)])).toThrow();
  });

  it("sums the last 2 days, next 3 days and week", () => {
    const s = stats({ snow: [1, 2, 3, 4, 5, 6, 7, 8, 9], tmax: Array(9).fill(0), tmin: Array(9).fill(-10), wind: Array(9).fill(20) })!;
    expect(s.past).toBe(3);
    expect(s.next3).toBe(12);
    expect(s.week).toBe(3 + 4 + 5 + 6 + 7 + 8 + 9);
  });

  it("ranks by the next 3 days, then the week", () => {
    const a = P("a", 43), b = P("b", 44), c = P("c", 45);
    const fc = parseForecast([day([0, 0, 1, 1, 1, 9, 9, 9, 9]), day([0, 0, 5, 5, 5, 0, 0, 0, 0]), day([0, 0, 1, 1, 1, 0, 0, 0, 0])], [a, b, c]);
    expect(rank([a, b, c], fc).map(r => r.place.id)).toEqual(["b", "a", "c"]);
  });

  it("flags storms at 15 cm and refreshes at 5 cm", () => {
    expect(flagFor(15)).toBe("storm");
    expect(flagFor(5)).toBe("refresh");
    expect(flagFor(4.9)).toBe("dry");
  });

  it("converts units", () => {
    expect(snow(25.4, "imperial")).toBe("10");
    expect(snow(2.54, "imperial")).toBe("1");
    expect(snow(3.25, "metric")).toBe("3.3");
    expect(temp(0, "imperial")).toBe("32°");
    expect(wind(16.09, "imperial")).toBe("10 mph");
  });
});
