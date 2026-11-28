import type { Amenities, ChecklistItem, Place, ResortStatus, SleepOption, SpotTag, Stop, StopDetails, Trip } from "./types";

/**
 * Trips arrive from share links, files and the research service, so treat them as untrusted:
 * keep only known fields, cap sizes, and drop anything malformed. Returns null if nothing usable is left.
 */
const str = (v: unknown, max = 400) => (typeof v === "string" ? v.slice(0, max) : "");
const num = (v: unknown, min: number, max: number) => (typeof v === "number" && isFinite(v) && v >= min && v <= max ? v : null);
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const TAGS: SpotTag[] = ["ok", "rep", "no", "pay", "mem"];
const STATUSES: ResortStatus[] = ["yes", "no", "call", "unknown"];
const ID = /^[a-z0-9][a-z0-9-]{0,40}$/;

export function cleanPlace(v: unknown): Place | null {
  const o = v as Record<string, unknown>;
  if (!o || typeof o !== "object") return null;
  const lat = num(o.lat, -90, 90), lon = num(o.lon, -180, 180), elev = num(o.elev, -100, 6500);
  const name = str(o.name, 80).trim();
  if (lat === null || lon === null || elev === null || !name) return null;
  const id = typeof o.id === "string" && ID.test(o.id) ? o.id : "";
  return { id, name, region: str(o.region, 80), lat, lon, elev };
}

function cleanOption(v: unknown): SleepOption | null {
  const o = v as Record<string, unknown>;
  if (!o || typeof o !== "object") return null;
  const name = str(o.name, 120).trim();
  if (!name) return null;
  const opt: SleepOption = { tag: TAGS.includes(o.tag as SpotTag) ? (o.tag as SpotTag) : "rep", name, details: str(o.details, 600) };
  const q = str(o.mapQuery, 160);
  if (q) opt.mapQuery = q;
  return opt;
}

export function cleanDetails(v: unknown): StopDetails | undefined {
  const o = v as Record<string, unknown>;
  if (!o || typeof o !== "object") return undefined;
  const sleep = cleanOption(o.sleep);
  if (!sleep) return undefined;
  const phone = str((o.sleep as Record<string, unknown>).phone, 30).replace(/[^\d+()\-. ]/g, "");
  const a = (o.amenities ?? {}) as Record<string, unknown>;
  const amenities: Amenities = { power: str(a.power, 200), water: str(a.water, 200), shower: str(a.shower, 200), generator: str(a.generator, 200), dump: str(a.dump, 200), gym: str(a.gym, 200) };
  const source = o.source === "ai" || o.source === "manual" ? o.source : "curated";
  const d: StopDetails = {
    status: STATUSES.includes(o.status as ResortStatus) ? (o.status as ResortStatus) : "unknown",
    statusText: str(o.statusText, 200),
    sleep: phone ? { ...sleep, phone } : sleep,
    amenities,
    options: arr(o.options, 12).map(cleanOption).filter((x): x is SleepOption => !!x),
    notes: arr(o.notes, 12).map(n => str(n, 400)).filter(Boolean),
    source,
  };
  const sources = arr(o.sources, 12).map(s => str(s, 500)).filter(s => /^https:\/\//.test(s));
  if (sources.length) d.sources = sources;
  const at = str(o.researchedAt, 40);
  if (at && !isNaN(Date.parse(at))) d.researchedAt = at;
  return d;
}

export function cleanTrip(v: unknown): Trip | null {
  const o = v as Record<string, unknown>;
  if (!o || typeof o !== "object") return null;
  const seen = new Set<string>();
  const withId = <T extends Place>(p: T, i: number): T => {
    let id = p.id || `p${i}`;
    while (seen.has(id)) id = `${id}-x`;
    seen.add(id);
    return { ...p, id };
  };
  const stops: Stop[] = arr(o.stops, 40).map((s, i) => {
    const p = cleanPlace(s); if (!p) return null;
    const details = cleanDetails((s as Record<string, unknown>).details);
    return withId(details ? { ...p, details } : p, i);
  }).filter((x): x is Stop => !!x);
  const watch = arr(o.watch, 40).map((w, i) => { const p = cleanPlace(w); return p ? withId(p, 100 + i) : null; }).filter((x): x is Place => !!x);
  const checklist: ChecklistItem[] = arr(o.checklist, 60).map((c, i) => {
    const r = c as Record<string, unknown>;
    const text = str(r?.text, 200).trim();
    return text ? { id: typeof r.id === "string" && ID.test(r.id) ? r.id : `c${i}`, text, done: r.done === true } : null;
  }).filter((x): x is ChecklistItem => !!x);
  if (!stops.length && !watch.length) return null;
  return { id: "imported", name: str(o.name, 60).trim() || "Shared trip", stops, watch, checklist, updatedAt: new Date().toISOString() };
}
