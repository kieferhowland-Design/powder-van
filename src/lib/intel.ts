import { storage } from "./storage";

export interface IntelPick { place: string; region?: string; why: string; source?: string; url?: string }
export interface Intel { updated: string; headline?: string; picks: IntelPick[]; note?: string }

const KEY = "pv2.intel";
export const cachedIntel = () => storage.get<Intel | null>(KEY, null);

/** The daily powder report, written to intel.json each morning by a scheduled search. */
export async function fetchIntel(): Promise<Intel | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}intel.json`, { cache: "no-cache" });
    if (!res.ok) return cachedIntel();
    const j = (await res.json()) as Intel;
    if (!j || !Array.isArray(j.picks)) return cachedIntel();
    storage.set(KEY, j);
    return j;
  } catch { return cachedIntel(); }
}

export const safeHttps = (u?: string) => (u && /^https:\/\//.test(u) ? u : undefined);
