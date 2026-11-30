import type { ComponentChildren } from "preact";

/**
 * The Bluebird sky card. Flat illustration with light realism: a graded sky, a hazy back range,
 * peaks with a lit and a shaded face, snowcaps that follow the ridges with blue-gray snow on the shady
 * side, faint rock bands, a small treeline for scale, and a snowfield that shades into the distance.
 *
 * `scene="range"` is the approved B+ composition (home, Prep, route overview). `scene="closeup"`
 * zooms in for destinations: a summit, a cliff with a cornice, or twin peaks, chosen by `seed`.
 * Shapes keep to the right and bottom so text at the top left sits on open sky; shorter cards crop
 * the sky, never the mountains.
 */
type Pt = [number, number];
let uid = 0;

/**
 * A natural snowcap for one peak: snow covers the summit and runs down both slopes, with an uneven
 * lower edge that sends fingers of snow down the gullies. The right half sits in shade.
 */
function snowcap(P: Pt, L: Pt, R: Pt, depth: number): { lit: string; shade: string } {
  const [px, py] = P;
  const A: Pt = [px + (L[0] - px) * depth, py + (L[1] - py) * depth];
  const B: Pt = [px + (R[0] - px) * depth * 0.9, py + (R[1] - py) * depth * 0.9];
  const h = Math.max(A[1], B[1]) - py;
  // A gently waving snowline: two soft tongues of snow reaching down the gullies.
  const n = 5, edge: Pt[] = [];
  for (let j = 1; j < n; j++) {
    const t = j / n, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t;
    const w = Math.abs(Math.sin(px * 0.31 + j * 1.7));
    edge.push([x, y + (j % 2 === 1 ? h * (0.18 + 0.22 * w) : -h * (0.06 + 0.06 * w))]);
  }
  const f = (q: Pt) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  /** Smooth curve through points, from first to last. */
  const smooth = (pts: Pt[]) => {
    let d = `L${f(pts[0])}`;
    for (let i = 1; i < pts.length - 1; i++) d += ` Q${f(pts[i])} ${f(mid(pts[i], pts[i + 1]))}`;
    return `${d} L${f(pts[pts.length - 1])}`;
  };
  const lit = `M${f(P)} L${f(B)} ${smooth([B, ...edge.slice().reverse(), A])} Z`;
  const half = edge.slice(Math.floor(edge.length / 2));
  const shade = `M${f(P)} L${f(B)} ${smooth([B, ...half.slice().reverse(), [px + 3, py + h * 0.6] as Pt])} Z`;
  return { lit, shade };
}

/** Ridge as alternating valley/peak points. Returns the body, shadow faces and snowcaps. */
function ridge(pts: Pt[], base: number, capFrac: number) {
  const body = `M${pts.map(p => p.join(" ")).join(" L")} L${pts[pts.length - 1][0]} ${base} L${pts[0][0]} ${base}Z`;
  const shade: string[] = [], lit: string[] = [], caps: string[] = [], capShade: string[] = [];
  for (let k = 1; k < pts.length - 1; k += 2) {
    const [px, py] = pts[k], [lx, ly] = pts[k - 1], [rx, ry] = pts[k + 1];
    const last = k + 1 === pts.length - 1;
    // Light comes from the upper left: the right-hand face is in shadow (running to the card edge on
    // the last peak, so no sliver is left), and a band down the left face catches the sun.
    shade.push(last
      ? `M${px} ${py} L${rx} ${ry} L${rx} ${base} L${px + (rx - px) * 0.12} ${base}Z`
      : `M${px} ${py} L${rx} ${ry} L${rx - (rx - px) * 0.35} ${base} L${px + (rx - px) * 0.12} ${base}Z`);
    // Sunlit left face: from the left ridge across to where the shadow begins, so each peak is two clean blocks.
    // Its lower-left corner meets the previous peak's shadow exactly, so no sliver shows between them.
    const joinX = k >= 3 ? lx - (lx - pts[k - 2][0]) * 0.35 : lx;
    lit.push(`M${px} ${py} L${lx} ${ly} L${joinX} ${base} L${px + (rx - px) * 0.12} ${base}Z`);
    const c = snowcap(pts[k], pts[k - 1], pts[k + 1], capFrac);
    caps.push(c.lit); capShade.push(c.shade);
  }
  return { body, shade: shade.join(" "), lit: lit.join(" "), caps: caps.join(" "), capShade: capShade.join(" ") };
}

function trees(x0: number, x1: number, y: number, h: number, n: number) {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1) + ((i * 37) % 7) - 3, th = h * (0.7 + ((i * 53) % 10) / 25);
    out.push(`M${x} ${y - th} L${x + th * 0.32} ${y} L${x - th * 0.32} ${y}Z`);
  }
  return out.join(" ");
}

export type CloseupArt = "summit" | "cliff" | "twins";
const ARTS: CloseupArt[] = ["summit", "cliff", "twins"];

/** Which close-up a destination gets. Tied to the place, not its position, so reordering stops keeps each picture. */
const ART_FOR: Record<string, CloseupArt> = {
  jackson: "cliff", bigsky: "summit", red: "twins", sunpeaks: "summit", silverstar: "cliff",
  revelstoke: "twins", lakelouise: "summit", sunshine: "cliff", panorama: "twins",
};
export function artFor(placeId: string): CloseupArt {
  if (ART_FOR[placeId]) return ART_FOR[placeId];
  let h = 0;
  for (const ch of placeId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ARTS[h % 3];
}

export function SkyCard({ seed = 0, size = "lg", scene = "range", art = "summit", label, children }: { seed?: number; size?: "lg" | "md" | "sm"; scene?: "range" | "closeup"; art?: CloseupArt; label?: string; children?: ComponentChildren }) {
  const H = size === "lg" ? 360 : size === "md" ? 270 : 190;
  const id = `sk${++uid}`;
  const mirror = seed % 2 === 1;
  return (
    <section class={`sky sky-${size}`} aria-label={label}>
      <svg viewBox="0 0 362 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--sky-top)" }} /><stop offset="1" style={{ stopColor: "var(--sky-bottom)" }} /></linearGradient>
          <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--sky-back)" }} /><stop offset="1" style={{ stopColor: "var(--haze)" }} /></linearGradient>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--sky-back-shade)" }} /><stop offset="0.75" style={{ stopColor: "var(--sky-back-shade)", stopOpacity: 0 }} /></linearGradient>
          <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--snow-far)" }} /><stop offset="0.6" style={{ stopColor: "var(--sky-snow)" }} /></linearGradient>
          <filter id={`${id}g`} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="9" /></filter>
          <filter id={`${id}m`} x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        <rect width="362" height="360" fill={`url(#${id}s)`} />
        {scene === "range" ? <><circle cx="312" cy={360 - H + 48} r="26" class="sky-glow" filter={`url(#${id}g)`} /><circle cx="312" cy={360 - H + 48} r="16" class="sky-orb" /></> : null}
        {scene === "range" ? <Range id={id} mirror={mirror} /> : art === "summit" ? <Summit id={id} /> : art === "cliff" ? <Cliff id={id} /> : <Twins id={id} />}
      </svg>
      <div class="sky-content">{children}</div>
    </section>
  );
}

/** The approved home composition, shaded. */
function Range({ id, mirror }: { id: string; mirror: boolean }) {
  const back = ridge([[0, 250], [46, 206], [76, 222], [124, 168], [160, 200], [204, 150], [248, 196], [286, 176], [362, 226]], 330, 0.42);
  const front = ridge([[0, 290], [70, 230], [110, 252], [170, 196], [218, 238], [268, 210], [362, 266]], 330, 0.4);
  return (
    <g transform={`translate(0 30)${mirror ? " translate(362 0) scale(-1 1)" : ""}`}>
      <defs>
        {/* Each range fades into a lighter haze toward its base, and shadows soften as they fall. */}
        <linearGradient id={`${id}fa`} gradientUnits="userSpaceOnUse" x1="0" y1="140" x2="0" y2="300"><stop offset="0" style={{ stopColor: "var(--far)" }} /><stop offset="1" style={{ stopColor: "var(--haze)" }} /></linearGradient>
        <linearGradient id={`${id}bk`} gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="300"><stop offset="0" style={{ stopColor: "var(--sky-back)" }} /><stop offset="1" style={{ stopColor: "var(--haze)" }} /></linearGradient>
      </defs>
      <path d="M0 214 L40 190 L92 200 L150 160 L186 176 L240 140 L300 164 L362 150 L362 330 L0 330Z" fill={`url(#${id}fa)`} opacity=".8" />
      <path d={back.body} fill={`url(#${id}bk)`} />
      <path d={back.shade} fill={`url(#${id}b)`} />
      <path d={back.caps} class="sky-snow" /><path d={back.capShade} class="sky-snow-shade" />
      <g filter={`url(#${id}m)`} class="sky-mist"><ellipse cx="90" cy="256" rx="90" ry="7" /></g>
      <path d={front.body} class="sky-front" />
      <path d={front.lit} class="sky-lit" />
      <path d={front.shade} class="sky-shade" />
      <path d={front.caps} class="sky-snow" /><path d={front.capShade} class="sky-snow-shade" />
      <path d={trees(24, 140, 296, 13, 10)} class="sky-trees" />
      <path d="M0 330 L0 302 C 80 280, 160 284, 230 300 S 330 306, 362 294 L362 330Z" fill={`url(#${id}f)`} />
      <path d="M20 312 q 30 -4 60 0 M110 318 q 40 -5 70 0 M240 312 q 30 -3 60 0 M300 322 q 20 -3 44 0" class="sky-ripple" />
      <path d="M182 300 q 8 8 0 14 q -9 6 2 14" class="sky-track" />
    </g>
  );
}

/** One big peak filling the right side, snow on the summit running down its gullies. */
function Summit({ id }: { id: string }) {
  const back = ridge([[0, 300], [110, 246], [170, 222], [214, 236], [250, 196], [292, 214], [362, 196]], 360, 0.38);
  const main = snowcap([282, 112], [222, 214], [312, 150], 0.55);
  const shoulder = snowcap([332, 142], [312, 150], [362, 168], 0.7);
  return (
    <g>
      <path d={back.body} fill={`url(#${id}h)`} />
      <path d={back.shade} fill={`url(#${id}b)`} />
      <path d={back.caps} class="sky-snow" /><path d={back.capShade} class="sky-snow-shade" />
      <g filter={`url(#${id}m)`} class="sky-mist"><ellipse cx="110" cy="272" rx="110" ry="8" /></g>
      <path d="M30 360 L170 262 L222 214 L282 112 L312 150 L332 142 L362 168 L362 360Z" class="sky-front" />
      <path d="M282 112 L312 150 L332 142 L362 168 L362 360 L300 360 L290 250 L298 190Z" class="sky-shade" />
      <path d="M282 112 L222 214 L170 262 L206 258 L246 208 L268 168Z" class="sky-lit" />
      <path d={main.lit} class="sky-snow" /><path d={main.shade} class="sky-snow-shade" />
      <path d={shoulder.lit} class="sky-snow" /><path d={shoulder.shade} class="sky-snow-shade" />
      <path d={trees(60, 200, 336, 15, 12)} class="sky-trees" />
      <path d="M0 360 L0 332 C 90 312, 200 320, 362 302 L362 360Z" fill={`url(#${id}f)`} />
      <path d="M20 344 q 40 -5 80 0 M140 348 q 40 -4 70 0 M260 338 q 30 -3 60 0" class="sky-ripple" />
      <path d="M226 318 q 9 6 0 12 q -10 5 2 12" class="sky-track" />
    </g>
  );
}

/**
 * A real cliff: a sheer rock wall on the right with a snow-covered top that slightly overhangs as a
 * cornice, pines along the rim for scale, vertical rock columns and cracks, snow on the ledges, and a
 * snowy apron at its foot.
 */
function Cliff({ id }: { id: string }) {
  const back = ridge([[0, 292], [70, 262], [130, 276], [196, 246], [240, 262], [300, 250], [362, 258]], 360, 0.45);
  const rim = [[222, 196], [250, 190], [278, 182], [306, 174], [334, 166], [362, 158]];
  const pine = (x: number, y: number, h: number) => `M${x} ${y - h} L${x + h * 0.3} ${y} L${x - h * 0.3} ${y}Z`;
  return (
    <g>
      <path d={back.body} fill={`url(#${id}h)`} />
      <path d={back.shade} fill={`url(#${id}b)`} />
      <path d={back.caps} class="sky-snow" /><path d={back.capShade} class="sky-snow-shade" />
      <g filter={`url(#${id}m)`} class="sky-mist"><ellipse cx="110" cy="290" rx="120" ry="8" /></g>
      {/* pines along the rim */}
      <path d={[pine(300, 176, 16), pine(312, 173, 22), pine(324, 170, 14), pine(342, 165, 20), pine(354, 162, 15)].join(" ")} class="sky-trees" />
      {/* the wall */}
      <path d="M222 196 L250 190 L278 182 L306 174 L334 166 L362 158 L362 360 L238 360 L234 332 L240 304 L230 278 L236 250 L226 226Z" class="sky-front" />
      <path d="M222 196 L250 190 L254 236 L248 280 L252 320 L246 360 L238 360 L234 332 L240 304 L230 278 L236 250 L226 226Z" class="sky-lit" />
      <path d="M276 184 L286 182 L290 250 L284 310 L290 360 L274 360 L278 300 L272 240Z M316 172 L332 168 L336 240 L330 300 L338 360 L318 360 L322 290 L314 230Z" class="sky-shade" />
      <path d="M238 256 L262 252 L266 258 L244 262Z M286 232 L312 228 L316 234 L292 237Z M246 304 L276 300 L280 306 L252 309Z M330 266 L352 262 L356 268 L336 271Z" class="sky-snow" />
      <path d="M292 237 L316 234 L316 238 L296 240Z M336 271 L356 268 L356 272 L340 274Z" class="sky-snow-shade" />
      {/* snow on top, overhanging the edge as a cornice */}
      <path d={`M214 199 ${rim.map(([x, y]) => `L${x} ${y - 4}`).join(" ")} L362 166 L334 174 L306 182 L278 190 L250 198 L226 204 L218 204Z`} class="sky-snow" />
      <path d="M214 199 L226 204 L218 204Z M226 204 L250 198 L246 202 L230 206Z" class="sky-snow-shade" />
      {/* snowy apron at the foot */}
      <path d="M90 360 C 150 336, 200 324, 238 318 C 280 312, 330 322, 362 318 L362 360Z" fill={`url(#${id}f)`} />
      <path d="M140 348 q 30 -4 60 0 M270 338 q 30 -3 56 0" class="sky-ripple" />
      <path d="M200 332 q -12 8 -4 14 q 8 6 -8 12" class="sky-track" />
    </g>
  );
}

/** Two peaks close together, snow on both summits running down the gullies. */
function Twins({ id }: { id: string }) {
  const left = snowcap([196, 150], [150, 246], [222, 192], 0.5);
  const right = snowcap([282, 120], [250, 176], [322, 196], 0.55);
  return (
    <g transform="translate(46 54) scale(0.88)">
      <path d="M-90 310 L90 252 L140 264 L362 196 L362 360 L-90 360Z" fill={`url(#${id}h)`} />
      <g filter={`url(#${id}m)`} class="sky-mist"><ellipse cx="60" cy="284" rx="120" ry="8" /></g>
      <path d="M20 360 L150 246 L196 150 L222 192 L250 176 L282 120 L322 196 L362 222 L362 360Z" class="sky-front" />
      <path d="M196 150 L222 192 L214 260 L200 360 L180 360 L196 240Z M282 120 L322 196 L362 222 L362 360 L320 360 L300 240Z" class="sky-shade" />
      <path d="M196 150 L150 246 L176 244 L204 196 L212 180Z M282 120 L250 176 L270 182 L286 150Z" class="sky-lit" />
      <path d={left.lit} class="sky-snow" /><path d={left.shade} class="sky-snow-shade" />
      <path d={right.lit} class="sky-snow" /><path d={right.shade} class="sky-snow-shade" />
      <path d="M222 192 L236 186 L250 176 L244 192 L232 198Z" class="sky-snow-shade" />
      <path d={trees(-40, 120, 336, 15, 11)} class="sky-trees" />
      <path d="M-60 360 L-60 330 C 100 312, 220 322, 380 306 L380 400 L-60 400Z" fill={`url(#${id}f)`} />
      <path d="M0 344 q 40 -5 80 0 M160 340 q 40 -4 70 0" class="sky-ripple" />
      <path d="M120 322 q 9 6 0 12 q -10 5 2 12" class="sky-track" />
    </g>
  );
}
