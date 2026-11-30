import type { ComponentChildren } from "preact";

/**
 * The Bluebird sky card. `scene="range"` is the approved B+ mockup: open sky, a soft sun (a moon in
 * dark mode), a light back range and a deep front range with jagged snowcaps, a snowfield and one
 * carved line. `scene="closeup"` zooms in for destinations: a big summit, a cliff with a cornice, or
 * twin peaks, chosen by `seed`, in the same colors. Shapes keep to the right and bottom so text at
 * the top left sits on open sky. Shorter cards crop the sky, never the mountains.
 */
export function SkyCard({ seed = 0, size = "lg", scene = "range", label, children }: { seed?: number; size?: "lg" | "md" | "sm"; scene?: "range" | "closeup"; label?: string; children?: ComponentChildren }) {
  const H = size === "lg" ? 360 : size === "md" ? 270 : 190;
  const mirror = seed % 2 === 1;
  return (
    <section class={`sky sky-${size}`} aria-label={label}>
      <svg viewBox="0 0 362 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        {scene === "range" ? <circle cx="312" cy={360 - H + 48} r="18" class="sky-orb" /> : null}
        {scene === "range" ? (
          <g transform={`translate(0 30)${mirror ? " translate(362 0) scale(-1 1)" : ""}`}>
            <path d="M0 250 L46 206 L76 222 L124 168 L160 200 L204 150 L248 196 L286 176 L362 226 L362 330 L0 330Z" class="sky-back" />
            <path d="M124 168 L136 184 L128 190 L144 194 L160 200 L150 204 L138 198 L126 202 L118 186Z M204 150 L218 168 L208 172 L226 180 L248 196 L232 192 L216 186 L206 188 L196 168Z" class="sky-snow" />
            <path d="M0 290 L70 230 L110 252 L170 196 L218 238 L268 210 L362 266 L362 330 L0 330Z" class="sky-front" />
            <path d="M170 196 L184 214 L176 220 L194 226 L218 238 L200 236 L186 230 L174 234 L162 216Z M70 230 L82 246 L74 250 L92 254 L110 252 L94 258 L80 256 L66 248Z" class="sky-snow" />
            <path d="M0 330 L0 302 C 80 280, 160 284, 230 300 S 330 306, 362 294 L362 330Z" class="sky-snow" />
            <path d="M182 300 q 8 8 0 14 q -9 6 2 14" class="sky-track" />
          </g>
        ) : seed % 3 === 0 ? <Summit /> : seed % 3 === 1 ? <Cliff /> : <Twins />}
      </svg>
      <div class="sky-content">{children}</div>
    </section>
  );
}

/** One big peak filling the right side, couloirs streaking down from the summit. */
function Summit() {
  return (
    <g>
      <path d="M0 300 L110 246 L170 222 L214 236 L250 196 L292 214 L362 196 L362 360 L0 360Z" class="sky-back" />
      <path d="M30 360 L170 262 L222 214 L282 112 L312 150 L332 142 L362 168 L362 360Z" class="sky-front" />
      <path d="M282 112 L222 214 L170 262 L206 258 L246 208 L268 168Z" class="sky-lit" />
      <path d="M282 112 L297 131 L291 130 L287 139 L281 131 L274 141 L267 138Z M332 142 L344 150 L338 150 L333 155 L326 146Z" class="sky-snow" />
      <path d="M272 174 L277 176 L263 238 L261 237Z M302 166 L306 168 L320 222 L318 223Z M244 214 L248 216 L232 258 L230 257Z" class="sky-snow" />
      <path d="M0 360 L0 332 C 90 312, 200 320, 362 302 L362 360Z" class="sky-snow" />
      <path d="M226 318 q 9 6 0 12 q -10 5 2 12" class="sky-track" />
    </g>
  );
}

/** A tall rock face on the right with an overhanging, snow-corniced lip above a landing slope. */
function Cliff() {
  return (
    <g>
      <path d="M0 292 L70 262 L130 276 L196 246 L240 262 L300 250 L362 258 L362 360 L0 360Z" class="sky-back" />
      <path d="M70 262 L82 272 L74 276 L92 280 L130 276 L104 284 L86 284 L66 274Z M196 246 L208 256 L200 260 L218 264 L240 262 L216 268 L202 268 L190 258Z" class="sky-snow" />
      <path d="M362 64 L324 76 L300 108 L310 146 L282 178 L294 208 L264 230 L230 240 L256 252 L282 274 L310 296 L362 306Z" class="sky-front" />
      <path d="M324 76 L300 108 L310 146 L282 178 L294 208 L264 230 L282 226 L306 206 L296 180 L322 150 L314 112 L336 82Z" class="sky-lit" />
      <path d="M224 240 L272 222 L282 229 L250 246Z M300 108 L318 103 L322 110 L306 113Z M282 178 L300 173 L304 180 L288 182Z M330 252 L348 247 L352 254 L336 256Z M340 150 L356 146 L358 152 L344 154Z" class="sky-snow" />
      <path d="M100 360 C 170 330, 240 312, 300 304 L362 306 L362 360Z" class="sky-snow" />
      <path d="M262 312 q -12 8 -4 16 q 8 7 -8 14" class="sky-track" />
    </g>
  );
}

/** Two jagged peaks close together, snow on their shoulders. */
function Twins() {
  return (
    <g transform="translate(46 54) scale(0.88)">
      <path d="M-90 310 L90 252 L140 264 L362 196 L362 360 L-90 360Z" class="sky-back" />
      <path d="M20 360 L150 246 L196 150 L222 192 L250 176 L282 120 L322 196 L362 222 L362 360Z" class="sky-front" />
      <path d="M196 150 L150 246 L176 244 L204 196 L212 180Z M282 120 L250 176 L270 182 L286 150Z" class="sky-lit" />
      <path d="M196 150 L207 167 L201 166 L197 173 L192 166 L184 175Z M282 120 L294 143 L288 140 L283 149 L278 141 L271 140Z" class="sky-snow" />
      <path d="M222 192 L236 186 L250 176 L244 196 L232 200Z M190 200 L194 202 L180 256 L178 255Z M280 180 L284 182 L296 232 L294 233Z" class="sky-snow" />
      <path d="M-60 360 L-60 330 C 100 312, 220 322, 380 306 L380 400 L-60 400Z" class="sky-snow" />
      <path d="M120 322 q 9 6 0 12 q -10 5 2 12" class="sky-track" />
    </g>
  );
}
