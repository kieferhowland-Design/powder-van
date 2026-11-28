import type { Place } from "./types";
import { slug } from "./ids";

/** Any named place in North America, for spots that aren't in the resort list. */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = new URLSearchParams({ name: query.trim(), count: "10", language: "en", format: "json" });
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${q}`, { signal });
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const json = (await res.json()) as { results?: { name: string; latitude: number; longitude: number; elevation?: number; admin1?: string; country_code?: string }[] };
  return (json.results ?? [])
    .filter(r => ["US", "CA", "MX"].includes(r.country_code ?? ""))
    .map(r => ({
      id: slug(r.name),
      name: r.name,
      region: [r.admin1, r.country_code === "US" ? "" : r.country_code].filter(Boolean).join(", "),
      lat: Math.round(r.latitude * 1000) / 1000,
      lon: Math.round(r.longitude * 1000) / 1000,
      elev: Math.round(r.elevation ?? 1500),
    }));
}
