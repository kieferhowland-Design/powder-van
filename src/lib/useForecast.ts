import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import { ForecastError, fetchForecast, placeKey } from "./forecast";
import { storage } from "./storage";
import type { Forecast, Place } from "./types";

const KEY = "pv2.forecast";
const STALE_MS = 30 * 60 * 1000;

export type ForecastStatus =
  | { kind: "loading" }
  | { kind: "live" }
  | { kind: "offline"; reason: ForecastError["kind"] }
  | { kind: "none"; reason: ForecastError["kind"] };

/** Forecast for every place in the trip, cached on the phone so it still shows with no signal. */
export function useForecast(places: Place[]) {
  const [fc, setFc] = useState<Forecast | null>(() => storage.get<Forecast | null>(KEY, null));
  const [status, setStatus] = useState<ForecastStatus>(() => (fc ? { kind: "live" } : { kind: "loading" }));
  const keys = places.map(placeKey).sort().join("|");
  const ctl = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    ctl.current?.abort();
    const c = new AbortController(); ctl.current = c;
    setStatus({ kind: "loading" });
    try {
      const next = await fetchForecast(places, c.signal);
      if (c.signal.aborted) return;
      // Keep data for places not in this request (other trips) so switching trips is instant.
      const merged: Forecast = { ...next, byKey: { ...(storage.get<Forecast | null>(KEY, null)?.byKey ?? {}), ...next.byKey } };
      storage.set(KEY, merged);
      setFc(merged);
      setStatus({ kind: "live" });
    } catch (e) {
      if (c.signal.aborted) return;
      const reason = e instanceof ForecastError ? e.kind : "network";
      setStatus(storage.get<Forecast | null>(KEY, null) ? { kind: "offline", reason } : { kind: "none", reason });
    }
  }, [keys]);

  useEffect(() => {
    const cached = storage.get<Forecast | null>(KEY, null);
    const missing = places.some(p => !cached?.byKey[placeKey(p)]);
    const stale = !cached || Date.now() - cached.fetchedAt > STALE_MS;
    if (places.length && (missing || stale)) load(); else setStatus({ kind: "live" });
    const onOnline = () => load();
    const onVisible = () => {
      const c = storage.get<Forecast | null>(KEY, null);
      if (document.visibilityState === "visible" && (!c || Date.now() - c.fetchedAt > STALE_MS)) load();
    };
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
