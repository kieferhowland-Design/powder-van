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

/** Ridge as alternating valley/peak points. Returns the body, shadow faces and snowcaps. */
function ridge(pts: Pt[], base: number, capFrac: number) {
  const body = `M${pts.map(p => p.join(" ")).join(" L")} L${pts[pts.length - 1][0]} ${base} L${pts[0][0]} ${base}Z`;
  const shade: string[] = [], caps: string[] = [], capShade: string[] = [];
  for (let k = 1; k < pts.length - 1; k += 2) {
    const [px, py] = pts[k], [lx, ly] = pts[k - 1], [rx, ry] = pts[k + 1];
    // Light comes from the upper left, so the right-hand face is in shadow.
    shade.push(`M${px} ${py} L${rx} ${ry} L${rx - (rx - px) * 0.35} ${base} L${px + (rx - px) * 0.12} ${base}Z`);
    const at = (x: number, y: number, t: number): Pt => [px + (x - px) * t, py + (y - py) * t];
    const L = at(lx, ly, capFrac), R = at(rx, ry, capFrac * 1.15), L2 = at(lx, ly, capFrac * 0.55), R2 = at(rx, ry, capFrac * 0.6);
    const mid: Pt = [px + (R[0] - px) * 0.15, py + (L[1] - py) * 1.05];
    caps.push(`M${px} ${py} L${mid[0]} ${mid[1]} L${(L[0] + L2[0]) / 2} ${L2[1] + 6} L${L[0]} ${L[1]} Z`);
    capShade.push(`M${px} ${py} L${R[0]} ${R[1]} L${(R[0] + R2[0]) / 2} ${R2[1] + 5} L${mid[0] + 3} ${mid[1] - 2} L${mid[0]} ${mid[1]}Z`);
  }
  return { body, shade: shade.join(" "), caps: caps.join(" "), capShade: capShade.join(" ") };
}

function trees(x0: number, x1: number, y: number, h: number, n: number) {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1) + ((i * 37) % 7) - 3, th = h * (0.7 + ((i * 53) % 10) / 25);
    out.push(`M${x} ${y - th} L${x + th * 0.32} ${y} L${x - th * 0.32} ${y}Z`);
  }
  return out.join(" ");
}

export function SkyCard({ seed = 0, size = "lg", scene = "range", label, children }: { seed?: number; size?: "lg" | "md" | "sm"; scene?: "range" | "closeup"; label?: string; children?: ComponentChildren }) {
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
        {scene === "range" ? <Range id={id} mirror={mirror} /> : seed % 3 === 0 ? <Summit id={id} /> : seed % 3 === 1 ? <Cliff id={id} /> : <Twins id={id} />}
      </svg>
      <div class="sky-content">{children}</div>
    </section>
  );
}

/** The approved home composition, shaded. */
function Range({ id, mirror }: { id: string; mirror: boolean }) {
  const back = ridge([[0, 250], [46, 206], [76, 222], [124, 168], [160, 200], [204, 150], [248, 196], [286, 176], [362, 226]], 330, 0.3);
  const front = ridge([[0, 290], [70, 230], [110, 252], [170, 196], [218, 238], [268, 210], [362, 266]], 330, 0.28);
  return (
    <g transform={`translate(0 30)${mirror ? " translate(362 0) scale(-1 1)" : ""}`}>
      <path d="M0 214 L40 190 L92 200 L150 160 L186 176 L240 140 L300 164 L362 150 L362 330 L0 330Z" class="sky-far" />
      <path d={back.body} fill={`url(#${id}h)`} />
      <path d={back.shade} fill={`url(#${id}b)`} />
      <path d="M124 168 L136 184 L128 190 L144 194 L160 200 L150 204 L138 198 L126 202 L118 186Z M204 150 L218 168 L208 172 L226 180 L248 196 L232 192 L216 186 L206 188 L196 168Z" class="sky-snow" />
      <path d="M124 168 L136 184 L128 190 L144 194 L160 200 L150 204 L138 198 L130 192Z M204 150 L218 168 L208 172 L226 180 L248 196 L232 192 L216 186 L210 176Z" class="sky-snow-shade" />
      <g filter={`url(#${id}m)`} class="sky-mist"><ellipse cx="90" cy="256" rx="90" ry="7" /><ellipse cx="270" cy="244" rx="100" ry="8" /></g>
      <path d={front.body} class="sky-front" />
      <path d={front.shade} class="sky-shade" />
      <path d="M40 270 l40 -6 M150 240 l36 -8 M200 262 l30 -4 M260 246 l40 4" class="sky-strata" />
      <path d="M170 196 L163 238 L170 290 M70 230 L65 262 L72 292 M268 210 L262 246 L270 292 M124 230 L130 270" class="sky-crease" />
      <path d="M170 196 L184 214 L176 220 L194 226 L218 238 L200 236 L186 230 L174 234 L162 216Z M70 230 L82 246 L74 250 L92 254 L110 252 L94 258 L80 256 L66 248Z" class="sky-snow" />
      <path d="M170 196 L184 214 L176 220 L194 226 L218 238 L200 236 L186 230 L178 222Z M70 230 L82 246 L74 250 L92 254 L110 252 L94 258 L80 256 L76 246Z" class="sky-snow-shade" />
      <path d={trees(24, 140, 296, 13, 10)} class="sky-trees" />
      <path d="M0 330 L0 302 C 80 280, 160 284, 230 300 S 330 306, 362 294 L362 330Z" fill={`url(#${id}f)`} />
      <path d="M20 312 q 30 -4 60 0 M110 318 q 40 -5 70 0 M240 312 q 30 -3 60 0 M300 322 q 20 -3 44 0" class="sky-ripple" />
      <path d="M182 300 q 8 8 0 14 q -9 6 2 14" class="sky-track" />
    </g>
  );
}

/** One big peak filling the right side, couloirs streaking down from the summit. */
function Summit({ id }: { id: string }) {
  const back = ridge([[0, 300], [110, 246], [170, 222], [214, 236], [250, 196], [292, 214], [362, 196]], 360, 0.3);
  return (
    <g>
      <path d={back.body} fill={`url(#${id}h)`} />
      <path d={back.shade} fill={`url(#${id}b)`} />
      <g filter={`url(#${id}m)`} class="sky-mist"><ellipse cx="110" cy="272" rx="110" ry="8" /></g>
      <path d="M30 360 L170 262 L222 214 L282 112 L312 150 L332 142 L362 168 L362 360Z" class="sky-front" />
      <path d="M282 112 L312 150 L332 142 L362 168 L362 360 L300 360 L290 250 L298 190Z" class="sky-shade" />
      <path d="M282 112 L222 214 L170 262 L206 258 L246 208 L268 168Z" class="sky-lit" />
      <path d="M190 290 l40 -8 M236 250 l34 -10 M300 214 l30 6 M310 270 l40 4 M250 300 l50 -6" class="sky-strata" />
      <path d="M282 112 L276 160 L284 232 L278 300 M252 196 L244 250 L250 300 M332 142 L328 200" class="sky-crease" />
      <path d="M282 112 L288 136 L281 142 L276 135 L268 143 L264 136Z" class="sky-snow" />
      <path d="M282 112 L299 132 L292 133 L289 141 L284 140 L288 136Z M332 142 L344 150 L338 151 L333 156 L328 149Z" class="sky-snow-shade" />
      <path d="M272 174 L277 176 L263 238 L261 237Z M244 214 L248 216 L232 258 L230 257Z" class="sky-snow" />
      <path d="M302 166 L306 168 L320 222 L318 223Z" class="sky-snow-shade" />
      <path d={trees(60, 200, 336, 15, 12)} class="sky-trees" />
      <path d="M0 360 L0 332 C 90 312, 200 320, 362 302 L362 360Z" fill={`url(#${id}f)`} />
      <path d="M20 344 q 40 -5 80 0 M140 348 q 40 -4 70 0 M260 338 q 30 -3 60 0" class="sky-ripple" />
      <path d="M226 318 q 9 6 0 12 q -10 5 2 12" class="sky-track" />
    </g>
  );
}

/** A tall rock face on the right with an overhanging, snow-corniced lip above a landing slope. */
function Cliff({ id }: { id: string }) {
  const back = ridge([[0, 292], [70, 262], [130, 276], [196, 246], [240, 262], [300, 250], [362, 258]], 360, 0.35);
  return (
    <g>
      <path d={back.body} fill={`url(#${id}h)`} />
      <path d={back.shade} fill={`url(#${id}b)`} />
      <path d={back.caps} class="sky-snow" /><path d={back.capShade} class="sky-snow-shade" />
      <g filter={`url(#${id}m)`} class="sky-mist"><ellipse cx="120" cy="290" rx="120" ry="8" /></g>
      <path d="M362 64 L324 76 L300 108 L310 146 L282 178 L294 208 L264 230 L230 240 L256 252 L282 274 L310 296 L362 306Z" class="sky-front" />
      <path d="M362 64 L340 82 L336 120 L346 160 L330 200 L344 240 L362 250Z M230 240 L256 252 L282 274 L310 296 L362 306 L362 280 L300 262 L262 244Z" class="sky-shade" />
      <path d="M324 76 L300 108 L310 146 L282 178 L294 208 L264 230 L282 226 L306 206 L296 180 L322 150 L314 112 L336 82Z" class="sky-lit" />
      <path d="M312 96 l22 -4 M304 128 l26 2 M300 162 l30 -6 M290 196 l34 4 M300 224 l40 -2 M318 260 l36 6" class="sky-strata" />
      <path d="M320 90 L316 130 L322 168 M304 186 L310 226 M336 200 L330 250 M346 110 L342 150" class="sky-crease" />
      <path d="M224 240 L272 222 L282 229 L250 246Z M300 108 L318 103 L322 110 L306 113Z M282 178 L300 173 L304 180 L288 182Z" class="sky-snow" />
      <path d="M250 246 L282 229 L286 234 L260 249Z M330 252 L348 247 L352 254 L336 256Z M340 150 L356 146 L358 152 L344 154Z" class="sky-snow-shade" />
      <path d="M100 360 C 170 330, 240 312, 300 304 L362 306 L362 360Z" fill={`url(#${id}f)`} />
      <path d="M200 346 q 30 -4 60 0 M290 330 q 30 -3 56 0" class="sky-ripple" />
      <path d="M262 312 q -12 8 -4 16 q 8 7 -8 14" class="sky-track" />
    </g>
  );
}

/** Two jagged peaks close together, snow on their shoulders. */
function Twins({ id }: { id: string }) {
  return (
    <g transform="translate(46 54) scale(0.88)">
      <path d="M-90 310 L90 252 L140 264 L362 196 L362 360 L-90 360Z" fill={`url(#${id}h)`} />
      <g filter={`url(#${id}m)`} class="sky-mist"><ellipse cx="60" cy="284" rx="120" ry="8" /></g>
      <path d="M20 360 L150 246 L196 150 L222 192 L250 176 L282 120 L322 196 L362 222 L362 360Z" class="sky-front" />
      <path d="M196 150 L222 192 L214 260 L200 360 L180 360 L196 240Z M282 120 L322 196 L362 222 L362 360 L320 360 L300 240Z" class="sky-shade" />
      <path d="M196 150 L150 246 L176 244 L204 196 L212 180Z M282 120 L250 176 L270 182 L286 150Z" class="sky-lit" />
      <path d="M120 300 l40 -6 M230 250 l30 -8 M270 290 l40 4 M300 236 l30 6" class="sky-strata" />
      <path d="M196 150 L191 200 L198 262 L192 320 M282 120 L278 172 L286 236 M250 176 L246 230" class="sky-crease" />
      <path d="M196 150 L199 166 L193 167 L189 174 L184 175Z M282 120 L284 140 L278 141 L271 140Z" class="sky-snow" />
      <path d="M196 150 L207 167 L201 166 L199 166Z M282 120 L294 143 L288 140 L284 140Z M222 192 L236 186 L250 176 L244 196 L232 200Z" class="sky-snow-shade" />
      <path d="M190 200 L194 202 L180 256 L178 255Z" class="sky-snow" />
      <path d="M280 180 L284 182 L296 232 L294 233Z" class="sky-snow-shade" />
      <path d={trees(-40, 120, 336, 15, 11)} class="sky-trees" />
      <path d="M-60 360 L-60 330 C 100 312, 220 322, 380 306 L380 400 L-60 400Z" fill={`url(#${id}f)`} />
      <path d="M0 344 q 40 -5 80 0 M160 340 q 40 -4 70 0" class="sky-ripple" />
      <path d="M120 322 q 9 6 0 12 q -10 5 2 12" class="sky-track" />
    </g>
  );
}
