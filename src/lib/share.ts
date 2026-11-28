import type { Trip } from "./types";
import { cleanTrip } from "./validate";

/**
 * Share links carry the whole trip in the URL fragment (after #), so nothing is uploaded anywhere:
 * JSON -> deflate -> base64url. A 9-stop trip with full notes comes to roughly 4 KB of link.
 */
const PREFIX = "import=";

const b64url = (bytes: Uint8Array) => {
  let s = ""; bytes.forEach(b => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
};

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  writer.write(data).catch(() => {});
  writer.close().catch(() => {});
  const chunks: Uint8Array[] = [];
  const reader = stream.readable.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

/** Only what a friend needs: no ticks on the checklist, no internal ids. */
export function shareable(trip: Trip) {
  return {
    v: 1,
    name: trip.name,
    stops: trip.stops,
    watch: trip.watch,
    checklist: trip.checklist.map(c => ({ text: c.text })),
  };
}

export async function encodeTrip(trip: Trip): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(shareable(trip)));
  return PREFIX + b64url(await pipe(json, new CompressionStream("deflate-raw")));
}

export async function decodeTrip(hash: string): Promise<Trip | null> {
  const h = hash.replace(/^#/, "");
  if (!h.startsWith(PREFIX)) return null;
  try {
    const bytes = await pipe(fromB64url(h.slice(PREFIX.length)), new DecompressionStream("deflate-raw"));
    if (bytes.length > 512 * 1024) return null;
    return cleanTrip(JSON.parse(new TextDecoder().decode(bytes)));
  } catch { return null; }
}

export const isImportHash = (hash: string) => hash.replace(/^#/, "").startsWith(PREFIX);

export async function shareUrl(trip: Trip, base = location.href.split("#")[0]): Promise<string> {
  return `${base}#${await encodeTrip(trip)}`;
}
