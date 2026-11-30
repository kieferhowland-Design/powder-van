/**
 * The home-screen scene, in the app's flat illustration style: deep sky, a rock cliff on the right
 * with spindrift blowing off its top, a steep untracked snow face with one carved line, tall pines,
 * and white peaks behind. The top-left sky stays empty for the greeting. Colors are theme tokens:
 * a bluebird morning in light mode, a gray night with stars in dark mode.
 */
function pine(x: number, base: number, h: number, key: string) {
  const tiers = 6, w = h * 0.28;
  const parts = [`M${x - 1} ${base} h2 v${-h * 0.16} h-2z`];
  for (let i = 0; i < tiers; i++) {
    const top = base - h + (i * h * 0.8) / tiers, bot = top + h * 0.3, half = (w * (i + 1.5)) / (tiers + 1.5);
    parts.push(`M${x} ${top} L${x + half} ${bot} L${x - half} ${bot}Z`);
  }
  return <path key={key} d={parts.join(" ")} class="h-tree" />;
}

export function Hero({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <section class="hero" aria-label={`${eyebrow}. ${title}`}>
      <svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--h-sky1)" }} /><stop offset="1" style={{ stopColor: "var(--h-sky2)" }} /></linearGradient>
          <filter id="hblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter>
        </defs>
        <rect width="400" height="320" fill="url(#hsky)" />
        <g class="h-stars">
          {[[40, 150], [90, 170], [150, 140], [200, 168], [250, 120], [300, 30], [230, 60], [180, 20], [120, 110], [20, 200], [270, 190], [330, 12]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 0.8 : 1.2} />)}
        </g>
        <circle cx="252" cy="50" r="12" class="h-orb" />

        {/* white peaks far behind */}
        <path d="M0 320 L0 252 L30 236 L60 246 L100 214 L136 238 L170 226 L210 250 L240 262 L240 320Z" class="h-range" />
        <path d="M100 214 L112 236 L104 246 L126 248 L136 238Z M30 236 L36 248 L60 246Z M170 226 L178 242 L196 246 L210 250Z" class="h-range-shade" />

        {/* landing slope under the cliff, with the skier's line down it */}
        <path d="M140 320 C 196 288, 250 262, 300 246 L400 234 L400 320Z" class="h-face" />
        <path d="M300 246 L400 234 L400 248 L312 258 C 262 272, 212 296, 168 320 L140 320 C 196 288, 250 262, 300 246Z" class="h-face-shade" />
        <path d="M258 266 q -16 10 -8 20 q 10 10 -10 20 q -16 8 -8 16" class="h-track" />

        {/* the cliff: runs off the top of the frame and overhangs at a cornice lip */}
        <path d="M400 0 L338 0 L326 24 L330 48 L314 74 L320 100 L304 124 L310 140 L280 150 L296 160 L318 168 L326 192 L344 214 L362 232 L400 236Z" class="h-rock" />
        <path d="M338 0 L326 24 L330 48 L314 74 L320 100 L304 124 L310 140 L320 132 L326 104 L336 80 L338 52 L346 22 L350 0Z" class="h-rock-lit" />
        <path d="M280 150 L296 160 L318 168 L326 192 L312 182 L298 168Z" class="h-under" />
        <path d="M356 0 L366 0 L360 58 L352 124 L346 122 L351 58Z" class="h-ledge" />
        <path d="M334 40 l14 -6 M322 88 l18 -4 M316 116 l20 2 M340 160 l22 -2 M334 200 l18 -8 M372 120 l20 -6 M376 60 l18 4" class="h-strata" />
        <path d="M330 48 L344 44 L346 50 L334 52Z M320 100 L334 96 L338 102 L324 104Z M326 192 L340 188 L344 194 L330 196Z M372 170 L386 166 L388 172 L376 174Z" class="h-ledge" />
        <path d="M278 150 L312 138 L318 143 L296 153Z" class="h-cornice" />
        {pine(380, 238, 34, "c1")}
        {pine(393, 240, 26, "c2")}

        {/* pines in the foreground */}
        {pine(18, 322, 74, "t1")}
        {pine(44, 322, 118, "t2")}
        {pine(74, 324, 92, "t3")}
        {pine(104, 326, 64, "t4")}

        {/* spray off the lip, following the skier */}
        <g class="h-plume" filter="url(#hblur)">
          <ellipse cx="276" cy="156" rx="18" ry="7" transform="rotate(28 276 156)" />
          <ellipse cx="262" cy="170" rx="14" ry="6" transform="rotate(28 262 170)" />
          <ellipse cx="322" cy="18" rx="16" ry="7" transform="rotate(-40 322 18)" />
        </g>
        <g class="h-flakes">
          {[[270, 150], [262, 158], [256, 176], [276, 170], [250, 168], [268, 182], [318, 30], [306, 14], [330, 8]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.1 : 1.7} />)}
        </g>

        {/* skier in the air */}
        <g class="h-skier" transform="rotate(-8 244 184)">
          <path d="M220 205 L268 186 M224 210 L271 191" class="h-skis" />
          <path d="M246 196 L240 187 L248 178" class="h-legs" />
          <path d="M248 178 L240 166" class="h-jacket" />
          <path d="M240 166 L229 171 M240 166 L253 161" class="h-arms" />
          <path d="M229 171 L217 187 M253 161 L268 150" class="h-poles" />
          <circle cx="236" cy="160.5" r="4.4" class="h-helmet" />
        </g>
      </svg>
      <div class="hero-text">
        <span class="hero-eyebrow">{eyebrow}</span>
        <span class="hero-title">{title}</span>
      </div>
    </section>
  );
}
