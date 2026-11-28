import type { Place, StopDetails } from "./types";
import { cleanDetails } from "./validate";

/** Set at build time. Without it the app hides the Research button. */
export const RESEARCH_URL: string = (import.meta.env.VITE_RESEARCH_URL ?? "").replace(/\/$/, "");
export const researchAvailable = () => RESEARCH_URL.length > 0;

export class ResearchError extends Error {
  constructor(message: string, readonly retryable: boolean) { super(message); }
}

/** Asks the research service to look up sleep spots and amenities. Takes 30–90 seconds. */
export async function researchStop(place: Place, signal?: AbortSignal): Promise<StopDetails> {
  if (!RESEARCH_URL) throw new ResearchError("Research isn't set up for this app yet.", false);
  let res: Response;
  try {
    res = await fetch(`${RESEARCH_URL}/research`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: place.name, region: place.region, lat: place.lat, lon: place.lon }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ResearchError("Couldn't reach the research service. Check your signal and try again.", true);
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; details?: unknown };
  if (res.status === 429) throw new ResearchError(body.error || "Too many lookups right now. Try again in a few minutes.", true);
  if (!res.ok) throw new ResearchError(body.error || `Research failed (${res.status}).`, res.status >= 500);
  const details = cleanDetails(body.details);
  if (!details) throw new ResearchError("The research came back incomplete. Try again.", true);
  return { ...details, source: "ai", researchedAt: details.researchedAt ?? new Date().toISOString() };
}
