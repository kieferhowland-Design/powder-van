import type { ComponentChildren } from "preact";

/**
 * The Bluebird sky card, drawn exactly as in the approved B+ mockup: open sky with a soft sun (a moon
 * in dark mode), a light back range and a deep blue front range with jagged snowcaps, a snowfield and
 * one carved line. Shorter cards crop the sky, never the mountains. Odd `seed`s mirror the scene so
 * neighbouring stops don't look identical.
 */
export function SkyCard({ seed = 0, size = "lg", label, children }: { seed?: number; size?: "lg" | "md" | "sm"; label?: string; children?: ComponentChildren }) {
  const H = size === "lg" ? 360 : size === "md" ? 270 : 190;
  const mirror = seed % 2 === 1;
  return (
    <section class={`sky sky-${size}`} aria-label={label}>
      <svg viewBox="0 0 362 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="312" cy={360 - H + 48} r="18" class="sky-orb" />
        <g transform={`translate(0 30)${mirror ? " translate(362 0) scale(-1 1)" : ""}`}>
          <path d="M0 250 L46 206 L76 222 L124 168 L160 200 L204 150 L248 196 L286 176 L362 226 L362 330 L0 330Z" class="sky-back" />
          <path d="M124 168 L136 184 L128 190 L144 194 L160 200 L150 204 L138 198 L126 202 L118 186Z M204 150 L218 168 L208 172 L226 180 L248 196 L232 192 L216 186 L206 188 L196 168Z" class="sky-snow" />
          <path d="M0 290 L70 230 L110 252 L170 196 L218 238 L268 210 L362 266 L362 330 L0 330Z" class="sky-front" />
          <path d="M170 196 L184 214 L176 220 L194 226 L218 238 L200 236 L186 230 L174 234 L162 216Z M70 230 L82 246 L74 250 L92 254 L110 252 L94 258 L80 256 L66 248Z" class="sky-snow" />
          <path d="M0 330 L0 302 C 80 280, 160 284, 230 300 S 330 306, 362 294 L362 330Z" class="sky-snow" />
          <path d="M182 300 q 8 8 0 14 q -9 6 2 14" class="sky-track" />
        </g>
      </svg>
      <div class="sky-content">{children}</div>
    </section>
  );
}
