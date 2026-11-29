import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import { ForecastError, fetchForecast, placeKey, type FetchOpts } from "./forecast";
import { storage } from "./storage";
import type { Forecast, Place } from "./types";

export type ForecastStatus =
  | { kind: "loading" }
  | { kind: "live" }
  | { kind: "offline"; reason: ForecastError["kind"] }
  | { kind: "none"; reason: ForecastError["kind"] };

/**
 * Hourly forecast for a set of places, cached on the phone under `key` so it still shows with no signal.
 * Refetches when older than `ttlMs`, when a place is missing, when the app comes back to the foreground,
 * or when the connection returns.
 */
export function useForecast(places: Place[], opts: FetchOpts, key: string, ttlMs: number) {
  const read = () => {
    const f = storage.get<Forecast | null>(key, null);
    // Ignore caches from older app versions that stored daily data.
    return f && Object.values(f.byKey).every(s => Array.isArray(s?.snow) && typeof s.start === "number") ? f : null;
  };
  const [fc, setFc] = useState<Forecast | null>(read);
  const [status, setStatus] = useState<ForecastStatus>(() => (fc ? { kind: "live" } : { kind: "loading" }));
  const keys = places.map(placeKey).sort().join("|");
  const ctl = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    if (!places.length) return;
    ctl.current?.abort();
    const c = new AbortController(); ctl.current = c;
    setStatus({ kind: "loading" });
    try {
      const next = await fetchForecast(places, opts, c.signal);
      if (c.signal.aborted) return;
      // Keep other places' data (other trips) so switching trips is instant.
      const merged: Forecast = { fetchedAt: next.fetchedAt, byKey: { ...(read()?.byKey ?? {}), ...next.byKey } };
      if (!storage.set(key, merged)) storage.set(key, next);
      setFc(merged);
      setStatus({ kind: "live" });
    } catch (e) {
      if (c.signal.aborted) return;
      const reason = e instanceof ForecastError ? e.kind : "network";
      setStatus(read() ? { kind: "offline", reason } : { kind: "none", reason });
    }
  }, [keys]);

  useEffect(() => {
    const due = () => { const c = read(); return !c || Date.now() - c.fetchedAt > ttlMs || places.some(p => !c.byKey[placeKey(p)]); };
    if (places.length && due()) load(); else setStatus({ kind: "live" });
    const onOnline = () => load();
    const onVisible = () => { if (document.visibilityState === "visible" && due()) load(); };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => { window.removeEventListener("online", onOnline); document.removeEventListener("visibilitychange", onVisible); ctl.current?.abort(); };
  }, [keys]);

  return { fc, status, reload: load };
}

export function ago(t: number, now = Date.now()) {
  const m = Math.round((now - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h} hr ago` : `${Math.round(h / 24)} days ago`;
}
