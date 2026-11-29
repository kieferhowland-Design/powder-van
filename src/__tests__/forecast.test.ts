import { describe, expect, it } from "vitest";
import { dailyBars, flagFor, freshest, hourlySnowCm, parseForecast, placeKey, rank, snow, snowRatio, stats, temp, wind } from "../lib/forecast";
import type { HourlySeries, Place } from "../lib/types";

const P = (id: string, lat: number): Place => ({ id, name: id, region: "", lat, lon: -106.8, elev: 2700 });
const H = 3600_000;

/** Builds an Open-Meteo hourly response starting at local midnight, Mountain time (UTC-7). */
function apiLoc(hours: { p: number; s?: number; t: number }[], startLocal = "2026-11-27T00:00") {
  const t0 = Date.parse(`${startLocal}:00Z`);
  return {
    utc_offset_seconds: -7 * 3600,
    hourly: {
      time: hours.map((_, i) => new Date(t0 + i * H).toISOString().slice(0, 16)),
      precipitation: hours.map(h => h.p),
      snowfall: hours.map(h => h.s ?? (h.t <= 0.5 ? h.p * 0.7 : 0)),
      temperature_2m: hours.map(h => h.t),
      wind_speed_10m: hours.map(() => 20),
    },
  };
}
const dry = (n: number, t = -5) => Array.from({ length: n }, () => ({ p: 0, t }));

describe("snow ratios", () => {
  it("uses denser snow near freezing and fluffier snow in the cold", () => {
    expect(snowRatio(0)).toBe(9);
    expect(snowRatio(-2)).toBe(12);
    expect(snowRatio(-6)).toBe(15);
    expect(snowRatio(-12)).toBe(18);
  });

  it("matches Steamboat's Nov 28 storm: 10.9 mm at about -2 °C is about 5 in, not the 3 in a flat 7:1 gives", () => {
    // Hourly precipitation and model snowfall from Open-Meteo for Steamboat mid-mountain, Nov 27–28 2026.
    const hours = [[0.7, 0.49, 0.7], [0.4, 0.28, 0.2], [0.4, 0.28, -0.2], [4.0, 2.8, -1.5], [1.1, 0.77, -1.2], [3.6, 2.52, -2.1], [1.1, 0.77, -2.4]];
    const flat = hours.reduce((a, [, s]) => a + s, 0) / 2.54;
    const adjusted = hours.reduce((a, [p, s, t]) => a + hourlySnowCm(p, s, t), 0) / 2.54;
    expect(flat).toBeCloseTo(3.0, 0);
    expect(adjusted).toBeGreaterThan(4.3);
    expect(adjusted).toBeLessThan(5.5); // the mid-mountain stake read 5"
  });

  it("keeps the model's rain/snow split", () => {
    expect(hourlySnowCm(2, 0, 3)).toBe(0); // all rain
    expect(hourlySnowCm(2, 0.7, -2)).toBeCloseTo(1.2); // half snow at 12:1
    expect(hourlySnowCm(0, 0, -10)).toBe(0);
  });
});

describe("forecast", () => {
  const now = Date.parse("2026-11-29T07:30:00Z") + 7 * H; // 7:30 am Mountain on Nov 29

  it("parses hourly data per place and counts an overnight storm as last 24 hrs", () => {
    // Nov 27 and 28 dry until 8 pm on the 28th, then 1 mm/hr at -6 °C until 6 am on the 29th, then dry.
    const hours = [...dry(24 + 20), ...Array.from({ length: 10 }, () => ({ p: 1, t: -6 })), ...dry(24 * 6 + 2)];
    const fc = parseForecast([apiLoc(hours)], [P("sb", 40.457)], now);
    const s = stats(fc.byKey[placeKey(P("sb", 40.457))], now)!;
    expect(s.last24).toBeCloseTo(10 * 1.5, 1); // 10 mm at 15:1 = 15 cm, all "last night"
    expect(s.next72).toBe(0);
    const bars = dailyBars(fc.byKey[placeKey(P("sb", 40.457))], now);
    expect(bars.find(b => b.today)?.date).toBe("2026-11-29");
    expect(bars.find(b => b.date === "2026-11-28")?.past).toBe(true);
  });

  it("rejects mismatched responses", () => {
    expect(() => parseForecast([apiLoc(dry(24))], [P("a", 1), P("b", 2)])).toThrow();
  });

  it("ranks by the next 72 hours, then fresh snow", () => {
    const series = (last24: number, next72: number): HourlySeries => {
      const i = 50, snowArr = Array(200).fill(0);
      snowArr[i - 1] = last24; snowArr[i + 2] = next72;
      return { start: now - i * H, offset: 0, snow: snowArr, temp: Array(200).fill(-5) };
    };
    const a = P("a", 1), b = P("b", 2), c = P("c", 3);
    const fc = { fetchedAt: now, byKey: { [placeKey(a)]: series(0, 10), [placeKey(b)]: series(5, 20), [placeKey(c)]: series(30, 10) } };
    const r = rank([a, b, c], fc, now);
    expect(r.map(x => x.place.id)).toEqual(["b", "c", "a"]);
    expect(freshest(r)!.place.id).toBe("c");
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
