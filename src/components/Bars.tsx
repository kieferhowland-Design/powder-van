import { PAST_DAYS, labelThreshold, snow } from "../lib/forecast";
import type { DailySeries, Units } from "../lib/types";

function dayLabel(iso: string, i: number) {
  if (i === PAST_DAYS) return "Today";
  const d = new Date(`${iso}T12:00:00`);
  return isNaN(+d) ? "" : d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2);
}

/** Daily snowfall, last 2 days then 7 ahead. `max` is shared across a list so heights compare. */
export function Bars({ series, days, max, units }: { series: DailySeries; days: string[]; max: number; units: Units }) {
  const label = series.snow.map((cm, i) => `${dayLabel(days[i], i)} ${snow(cm, units)}`).join(", ");
  return (
    <div class="bars" style={{ "--n": series.snow.length }} role="img" aria-label={`Daily snowfall: ${label}`}>
      {series.snow.map((cm, i) => (
        <div class={`bar${i < PAST_DAYS ? " past" : i === PAST_DAYS ? " today" : ""}`} key={i}>
          <span class="v">{cm >= labelThreshold(units) ? snow(cm, units) : ""}</span>
          <span class="c"><i style={{ height: `${Math.max(2, Math.round((cm / max) * 100))}%` }} /></span>
          <span class="d">{dayLabel(days[i], i)}</span>
        </div>
      ))}
    </div>
  );
}
