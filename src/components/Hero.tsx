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
        <circle cx="300" cy="74" r="13" class="h-orb" />

        {/* white peaks behind */}
        <path d="M0 320 L0 246 L34 228 L58 238 L96 204 L128 230 L160 218 L196 236 L232 214 L268 240 L300 262 L300 320Z" class="h-range" />
        <path d="M96 204 L108 226 L100 236 L120 240 L128 230Z M232 214 L240 232 L232 244 L256 246 L268 240Z M34 228 L40 240 L58 238Z" class="h-range-shade" />

        {/* tall pines in the middle ground */}
        {pine(214, 306, 132, "t1")}
        {pine(246, 300, 96, "t2")}
        {pine(272, 288, 78, "t3")}
        {pine(186, 312, 70, "t4")}

        {/* steep snow face under the cliff */}
        <path d="M400 186 L362 212 L330 250 L296 292 L270 320 L400 320Z" class="h-face" />
        <path d="M362 212 L374 228 L342 268 L316 320 L270 320 L296 292 L330 250Z" class="h-face-shade" />
        <path d="M358 226 q -14 10 -6 18 q 10 8 -6 16 q -16 8 -4 16 q 10 7 -6 16 q -12 7 -6 14" class="h-track" />

        {/* rock cliff */}
        <path d="M400 34 L384 46 L368 52 L358 76 L350 106 L358 130 L346 158 L354 188 L362 212 L400 186Z" class="h-rock" />
        <path d="M368 52 L358 76 L350 106 L358 130 L366 118 L372 88 L380 64Z M346 158 L354 188 L360 176 L356 160Z" class="h-rock-lit" />
        <path d="M356 92 l16 -4 M354 120 l18 -2 M352 150 l20 4 M356 176 l22 -6" class="h-strata" />
        <path d="M350 106 L364 102 L368 108 L356 112Z M346 158 L360 154 L364 160 L350 162Z M368 52 L384 46 L386 52 L372 56Z" class="h-ledge" />
        {pine(388, 46, 34, "c1")}
        {pine(376, 52, 24, "c2")}

        {/* spindrift blowing off the cliff */}
        <g class="h-plume" filter="url(#hblur)">
          <ellipse cx="358" cy="50" rx="22" ry="12" transform="rotate(-40 358 50)" />
          <ellipse cx="340" cy="32" rx="20" ry="10" transform="rotate(-40 340 32)" />
          <ellipse cx="322" cy="16" rx="16" ry="8" transform="rotate(-40 322 16)" />
          <ellipse cx="306" cy="4" rx="12" ry="6" transform="rotate(-40 306 4)" />
        </g>
        <g class="h-flakes">
          {[[340, 60], [326, 44], [312, 34], [346, 30], [300, 24], [330, 8], [360, 20], [318, 56], [292, 40], [306, 6]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.1 : 1.7} />)}
        </g>
      </svg>
      <div class="hero-text">
        <span class="hero-eyebrow">{eyebrow}</span>
        <span class="hero-title">{title}</span>
      </div>
    </section>
  );
}
