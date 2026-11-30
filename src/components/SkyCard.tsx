import type { ComponentChildren } from "preact";

/**
 * The Bluebird sky card: a rounded card of open sky with a soft sun (a moon in dark mode) and two
 * layers of snowcapped peaks over a snowfield with one carved line. Text sits in the open sky at the
 * top. `seed` shifts the peaks so each stop gets its own skyline; `size` sets the height.
 */
export function SkyCard({ seed = 0, size = "lg", label, children }: { seed?: number; size?: "lg" | "md" | "sm"; label?: string; children?: ComponentChildren }) {
  const H = size === "lg" ? 360 : size === "md" ? 270 : 190;
  const rnd = (i: number) => { const x = Math.sin((seed + 1) * 91.3 + i * 37.7) * 10000; return x - Math.floor(x); };
  // Peaks stay in the bottom third so text above sits on plain sky. Snowcaps follow each slope.
  const peaks = (base: number, amp: number, n: number, phase: number) => {
    const step = 362 / n;
    const pts: [number, number][] = [[-10, base]];
    for (let i = 0; i < n; i++) {
      const x = -10 + step * (i + 0.5) + (rnd(i + phase) - 0.5) * step * 0.3;
      pts.push([x, base - amp * (0.55 + rnd(i + phase + 9) * 0.45)]);
      pts.push([-10 + step * (i + 1), base - amp * 0.12 * rnd(i + phase + 3)]);
    }
    pts.push([372, base]);
    const caps: string[] = [];
    for (let k = 1; k < pts.length - 1; k += 2) {
      const [px, py] = pts[k], [lx, ly] = pts[k - 1], [rx, ry] = pts[k + 1];
      const f = 0.28, at = (x0: number, y0: number, t: number) => [px + (x0 - px) * t, py + (y0 - py) * t];
      const [Lx, Ly] = at(lx, ly, f), [Rx, Ry] = at(rx, ry, f), [L2x, L2y] = at(lx, ly, f * 0.62), [R2x, R2y] = at(rx, ry, f * 0.7);
      caps.push(`M${px} ${py} L${Rx} ${Ry} L${(R2x + px) / 2} ${R2y + 3} L${px} ${(Ly + Ry) / 2 - 2} L${(L2x + px) / 2} ${L2y + 4} L${Lx} ${Ly}Z`);
    }
    return { body: `M${pts.map(p => p.map(v => v.toFixed(1)).join(" ")).join(" L")} L372 ${H} L-10 ${H}Z`, caps: caps.join(" ") };
  };
  const back = peaks(H * 0.86, H * (size === "sm" ? 0.26 : 0.22), 4, 0);
  const front = peaks(H * 0.93, H * (size === "sm" ? 0.2 : 0.16), 3, 20);
  const field = `M0 ${H} L0 ${H - H * 0.08} C 80 ${H - H * 0.14}, 160 ${H - H * 0.12}, 230 ${H - H * 0.07} S 330 ${H - H * 0.05}, 362 ${H - H * 0.1} L362 ${H}Z`;
  const tx = 150 + rnd(5) * 80;
  return (
    <section class={`sky sky-${size}`} aria-label={label}>
      <svg viewBox={`0 0 362 ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx={312 - rnd(7) * 30} cy={H * 0.14} r={size === "sm" ? 12 : 18} class="sky-orb" />
        <path d={back.body} class="sky-back" />
        <path d={back.caps} class="sky-snow" />
        <path d={front.body} class="sky-front" />
        <path d={front.caps} class="sky-snow" />
        <path d={field} class="sky-snow" />
        <path d={`M${tx} ${H - H * 0.07} q 8 6 0 11 q -9 5 2 11`} class="sky-track" />
      </svg>
      <div class="sky-content">{children}</div>
    </section>
  );
}
