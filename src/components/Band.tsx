import type { ComponentChildren } from "preact";

/**
 * The Untracked mountain scene: sky, a sun or moon, stars at night, three ranges with snowcaps,
 * pines, falling snow, and one fresh line carved down an untracked slope. Colors come from theme
 * tokens, so it's a bright morning in light mode and a gray night in dark mode. `seed` varies the
 * ridgelines and the line so every stop gets its own mountain.
 */
export function Band({ num, region, seed, tall, children }: { num?: number; region?: string; seed: number; tall?: boolean; children?: ComponentChildren }) {
  const W = 400, H = tall ? 230 : 160;
  const rnd = (i: number) => { const x = Math.sin(seed * 999 + i * 77.7) * 10000; return x - Math.floor(x); };

  /** A ridgeline of pointed peaks: each peak gets its own height and width, with a little rock texture. */
  const ridge = (base: number, amp: number, period: number, phase: number) => {
    const pts: [number, number][] = [];
    for (let x = -20; x <= W + 20; x += 8) {
      const t = (x + phase + seed * 37) / period;
      const k = Math.floor(t), f = t - k;
      const peakAmp = amp * (0.55 + rnd(k + phase) * 0.45);
      const shape = Math.pow(1 - Math.abs(f * 2 - 1), 1.15);
      pts.push([x, base - peakAmp * shape - rnd(x + phase) * amp * 0.06]);
    }
    return pts;
  };
  const toPath = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} L${W + 20} ${H} L-20 ${H}Z`;

  const far = ridge(H * 0.58, H * 0.3, 70, 0);
  const mid = ridge(H * 0.8, H * 0.42, 110, 55);
  const capLine = Math.min(...mid.map(p => p[1])) + H * 0.16;
  const id = `b${seed}${tall ? "t" : ""}`;

  // Foreground: a long untracked snow slope rising to the left.
  const slope = `M-20 ${H * 0.86} C ${W * 0.25} ${H * 0.72}, ${W * 0.55} ${H * 0.8}, ${W + 20} ${H * 0.9} L${W + 20} ${H} L-20 ${H}Z`;
  // One carved line down the slope.
  const sx = W * (0.18 + rnd(3) * 0.2);
  const track = `M${sx} ${H * 0.8} q 14 8 0 14 q -14 6 2 13 q 16 6 2 13 q -12 5 6 ${H * 0.1}`;
  const trees = Array.from({ length: 9 }, (_, i) => {
    const x = W * (0.5 + i * 0.06 + rnd(i + 10) * 0.03), h = 10 + rnd(i + 20) * 12, y = H * 0.84 + rnd(i + 30) * 6;
    return `M${x} ${y - h} l${h * 0.38} ${h} h${-h * 0.76}z`;
  }).join(" ");
  const stars = Array.from({ length: 26 }, (_, i) => [rnd(i + 40) * W, rnd(i + 70) * H * 0.45, 0.4 + rnd(i + 90) * 0.9]);
  const orbX = tall ? W * (0.86 + rnd(5) * 0.06) : W * (0.6 + rnd(5) * 0.1), orbY = H * (tall ? 0.12 : 0.2);

  return (
    <div class={`band${tall ? " tall" : ""}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--h-sky1)" }} /><stop offset="1" style={{ stopColor: "var(--h-sky2)" }} /></linearGradient>
          <clipPath id={`${id}c`}><path d={toPath(mid)} /></clipPath>
        </defs>
        <rect width={W} height={H} fill={`url(#${id}s)`} />
        <g class="h-stars">{stars.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>
        <circle cx={orbX} cy={orbY} r={H * 0.07} class="h-orb" />
        <path d={toPath(far)} class="h-range" />
        <path d={toPath(mid)} class="h-rock" />
        <rect x="0" y="0" width={W} height={capLine} clip-path={`url(#${id}c)`} class="h-face" />
        {/* a rock buttress on the right, like the cliff on the home scene */}
        <g transform={`translate(0 ${H - 160}) scale(1 ${0.92 + rnd(8) * 0.16})`} style={{ transformOrigin: `400px ${H}px` }}>
          <path d="M400 18 L376 28 L364 54 L370 76 L354 98 L362 116 L350 132 L346 160 L400 160Z" class="h-rock" />
          <path d="M376 28 L364 54 L370 76 L354 98 L362 116 L368 104 L376 80 L372 56 L382 30Z" class="h-rock-lit" />
          <path d="M368 64 l14 -3 M360 106 l16 -2 M380 130 l14 -4" class="h-strata" />
          <path d="M364 54 L376 50 L378 56 L368 58Z M354 98 L366 95 L368 100 L358 102Z" class="h-ledge" />
        </g>
        <path d={slope} class="h-face" />
        <path d={trees} class="h-tree" />
        <path d={track} class="h-track" />
      </svg>
      <div class="snowfall" aria-hidden="true" />
      {num ? <span class="num">{num}</span> : null}
      {region ? <span class="region">{region}</span> : null}
      {children ? <div class="band-content">{children}</div> : null}
    </div>
  );
}
