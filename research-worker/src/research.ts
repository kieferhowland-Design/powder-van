import Anthropic from "@anthropic-ai/sdk";

export interface ResearchInput { name: string; region: string; lat: number; lon: number }

/** The shape the app's StopDetails expects (the app validates it again on arrival). */
export const DETAILS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["status", "statusText", "sleep", "amenities", "options", "notes", "sources"],
  properties: {
    status: { type: "string", enum: ["yes", "no", "call", "unknown"], description: "Can a self-contained vehicle (van, RV, truck camper or car) sleep overnight on resort property? call = unclear, phone first." },
    statusText: { type: "string", description: "Under 15 words, e.g. 'Lower lot, permit from attendant after 3 pm'." },
    sleep: {
      type: "object", additionalProperties: false, required: ["tag", "name", "details", "mapQuery", "phone"],
      properties: {
        tag: { type: "string", enum: ["ok", "rep", "no", "pay", "mem"], description: "ok = officially allowed and free/cheap, rep = reported by travelers (iOverlander, forums) but not official, pay = paid campground/lot, mem = needs a membership (Harvest Hosts etc), no = not allowed." },
        name: { type: "string" },
        details: { type: "string", description: "Price, how to register, drive time to the lifts. Under 40 words." },
        mapQuery: { type: "string", description: "Text that finds it on Google Maps: name plus town." },
        phone: { type: "string", description: "Phone number, or empty string." },
      },
    },
    amenities: {
      type: "object", additionalProperties: false, required: ["power", "water", "shower", "generator", "dump", "gym"],
      properties: {
        power: { type: "string" }, water: { type: "string" }, shower: { type: "string" },
        generator: { type: "string", description: "Generator rules at the sleep spot." },
        dump: { type: "string" }, gym: { type: "string", description: "Nearest Planet Fitness or gym with showers, with address and drive time." },
      },
    },
    options: {
      type: "array", maxItems: 5, description: "Other free or cheap overnight options, cheapest legal first. Include spots that are banned (tag no) when people commonly try them.",
      items: {
        type: "object", additionalProperties: false, required: ["tag", "name", "details", "mapQuery"],
        properties: { tag: { type: "string", enum: ["ok", "rep", "no", "pay", "mem"] }, name: { type: "string" }, details: { type: "string" }, mapQuery: { type: "string" } },
      },
    },
    notes: { type: "array", maxItems: 4, items: { type: "string" }, description: "Practical warnings: pass closures, bylaws, permits, cell service." },
    sources: { type: "array", maxItems: 8, items: { type: "string" }, description: "https URLs you actually used." },
  },
} as const;

const SYSTEM = `You research winter overnight options for people skiing out of a self-contained vehicle: a van, RV, truck camper or car. Assume no hookups are needed, and note length limits whenever a spot has them (many lots and pullouts can't fit big RVs or trailers).
For the ski area you're given, search the web and find: whether the resort allows overnight parking, the cheapest LEGAL place to sleep nearby, and where to get power, water, showers and a dump station in winter.
Rules:
- Prefer official sources (resort parking pages, town bylaws, park services) and say when something comes only from iOverlander, Campendium or forum reports (tag "rep").
- Winter matters: many campgrounds, taps and dump stations close in winter. Say so when that's the case.
- Never present a street or lot as legal unless a source says so. If you can't confirm something, write "Not found. Ask locally." rather than guessing.
- Keep every field short and plain. Prices in local currency with the currency named.
- sources must be https URLs from your searches.`;

export class ResearchFailure extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

/** One research run: web search plus structured output, continuing if the server pauses a long turn. */
export async function research(client: Anthropic, input: ResearchInput): Promise<unknown> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{
    role: "user",
    content: `Ski area: ${input.name}${input.region ? `, ${input.region}` : ""} (lat ${input.lat}, lon ${input.lon}). Research it now.`,
  }];

  for (let turn = 0; turn < 4; turn++) {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      output_config: { effort: "medium", format: { type: "json_schema", schema: DETAILS_SCHEMA as unknown as Record<string, unknown> } },
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 8 }],
      messages,
    });

    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    if (response.stop_reason === "refusal") throw new ResearchFailure("The research request was declined.", 422);
    if (response.stop_reason === "max_tokens") throw new ResearchFailure("The research ran too long. Try again.", 502);
    return parseDetails(response.content);
  }
  throw new ResearchFailure("The research took too many steps. Try again.", 502);
}

/** The JSON answer is the text after the last search result. */
export function parseDetails(content: Anthropic.Beta.BetaContentBlock[]): unknown {
  let lastTool = -1;
  content.forEach((b, i) => { if (b.type !== "text" && b.type !== "thinking") lastTool = i; });
  const text = content.slice(lastTool + 1).filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map(b => b.text).join("").trim();
  const candidates = [text, text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)];
  for (const c of candidates) {
    try { const v = JSON.parse(c); if (v && typeof v === "object") return v; } catch { /* try next */ }
  }
  throw new ResearchFailure("The research came back in an unexpected format. Try again.", 502);
}
