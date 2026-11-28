import Anthropic from "@anthropic-ai/sdk";
import { research, ResearchFailure, type ResearchInput } from "./research";

export interface Env {
  ANTHROPIC_API_KEY: string;
  /** Comma-separated origins allowed to call this worker, e.g. https://you.github.io */
  ALLOWED_ORIGINS: string;
  /** Optional Cloudflare rate-limiting binding (see wrangler.toml). */
  RESEARCH_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

const CACHE_DAYS = 14;

function cors(origin: string | null, env: Env): Record<string, string> {
  const allowed = env.ALLOWED_ORIGINS.split(",").map(s => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" };
}

const json = (body: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

export function parseInput(v: unknown): ResearchInput | null {
  const o = v as Record<string, unknown>;
  if (!o || typeof o !== "object") return null;
  const name = typeof o.name === "string" ? o.name.trim().slice(0, 80) : "";
  const region = typeof o.region === "string" ? o.region.trim().slice(0, 80) : "";
  const lat = Number(o.lat), lon = Number(o.lon);
  if (!name || !isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  // Ski areas only: keep the prompt to a place name, not free text.
  if (/[<>{}\n]/.test(name + region)) return null;
  return { name, region, lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000 };
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const origin = request.headers.get("origin");
    const h = cors(origin, env);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return new Response(null, { status: h["access-control-allow-origin"] ? 204 : 403, headers: h });
    if (url.pathname === "/health") return json({ ok: true }, 200, h);
    if (url.pathname !== "/research" || request.method !== "POST") return json({ error: "Not found" }, 404, h);
    if (!h["access-control-allow-origin"]) return json({ error: "This app isn't allowed to use the research service." }, 403, {});
    if (!env.ANTHROPIC_API_KEY) return json({ error: "The research service has no API key set." }, 500, h);

    const input = parseInput(await request.json().catch(() => null));
    if (!input) return json({ error: "Send a ski area name and coordinates." }, 400, h);

    // Same place within two weeks: serve the saved answer instead of paying for a new search.
    const cache = caches.default;
    const cacheKey = new Request(`https://research.cache/${encodeURIComponent(input.name.toLowerCase())}/${input.lat}/${input.lon}`);
    const hit = await cache.match(cacheKey);
    if (hit) return json(await hit.json(), 200, { ...h, "x-cache": "hit" });

    if (env.RESEARCH_LIMITER) {
      const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
      const { success } = await env.RESEARCH_LIMITER.limit({ key: ip });
      if (!success) return json({ error: "Too many lookups from this phone. Try again in a few minutes." }, 429, h);
    }

    try {
      const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 170_000, maxRetries: 1 });
      const details = await research(client, input);
      const body = { details: { ...(details as object), researchedAt: new Date().toISOString() } };
      ctx.waitUntil(cache.put(cacheKey, new Response(JSON.stringify(body), { headers: { "cache-control": `max-age=${CACHE_DAYS * 86400}` } })));
      return json(body, 200, h);
    } catch (e) {
      if (e instanceof ResearchFailure) return json({ error: e.message }, e.status, h);
      if (e instanceof Anthropic.RateLimitError) return json({ error: "The research service is busy. Try again in a minute." }, 429, h);
      if (e instanceof Anthropic.AuthenticationError) return json({ error: "The research service's API key isn't valid." }, 500, h);
      if (e instanceof Anthropic.APIError) return json({ error: `Research failed (${e.status ?? "network"}). Try again.` }, 502, h);
      return json({ error: "Research failed. Try again." }, 500, h);
    }
  },
};
