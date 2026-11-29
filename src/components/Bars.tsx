import { labelThreshold, snow, type DayBar } from "../lib/forecast";
import type { Units } from "../lib/types";

function dayLabel(b: DayBar) {
  if (b.today) return "Today";
  const d = new Date(`${b.date}T12:00:00`);
  return isNaN(+d) ? "" : d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2);
}

/** Snowfall per day. `max` is shared across a list so bar heights compare between places. */
export function Bars({ bars, max, units }: { bars: DayBar[]; max: number; units: Units }) {
  const label = bars.map(b => `${dayLabel(b)} ${snow(b.snow, units)}`).join(", ");
  return (
    <div class="bars" style={{ "--n": bars.length }} role="img" aria-label={`Daily snowfall: ${label}`}>
      {bars.map(b => (
        <div class={`bar${b.past ? " past" : b.today ? " today" : ""}`} key={b.date}>
          <span class="v">{b.snow >= labelThreshold(units) ? snow(b.snow, units) : ""}</span>
          <span class="c"><i style={{ height: `${Math.max(2, Math.round((b.snow / max) * 100))}%` }} /></span>
          <span class="d">{dayLabel(b)}</span>
        </div>
      ))}
    </div>
  );
}
