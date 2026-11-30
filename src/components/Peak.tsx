/**
 * One big mountain: a lit rock face and a shaded one, a jagged snowcap, snow down the couloirs,
 * a smaller shoulder peak, a snowfield with a few rocks, and one carved line. No sky box, so it sits
 * on the page background. Colors come from theme tokens (morning in light mode, gray night in dark).
 */
export function Peak() {
  return (
    <svg class="peak" viewBox="0 0 200 170" role="img" aria-label="Mountain">
      <circle cx="158" cy="34" r="17" class="pk-orb" />
      {/* shoulder peak */}
      <polygon points="118,170 152,80 166,94 200,138 200,170" class="pk-far" />
      <polygon points="146,96 152,80 160,89 156,93 151,90" class="pk-snow" />
      {/* main mountain: lit face, shaded face */}
      <polygon points="6,170 58,92 72,98 102,26 97,62 105,96 96,130 102,170" class="pk-lit" />
      <polygon points="102,26 120,56 131,50 162,116 188,170 102,170 96,130 105,96 97,62" class="pk-shade" />
      {/* rock bands */}
      <polyline points="40,128 52,122 66,126" class="pk-line" />
      <polyline points="124,110 136,104 148,112" class="pk-line" />
      <polyline points="78,112 88,106" class="pk-line" />
      {/* snowcap */}
      <polygon points="82,66 102,26 98,54 93,72 88,66 84,74" class="pk-snow" />
      <polygon points="102,26 120,56 114,62 109,58 106,70 98,54" class="pk-snow-shade" />
      <polygon points="58,92 72,98 66,104 62,98 56,102" class="pk-snow" />
      {/* couloirs */}
      <polygon points="93,72 96,74 100,104 97,110" class="pk-snow" />
      <polygon points="109,58 112,62 120,92 116,96" class="pk-snow-shade" />
      <polygon points="74,96 77,98 80,122 76,126" class="pk-snow" />
      <polygon points="129,52 132,56 142,84 138,86" class="pk-snow-shade" />
      {/* snowfield and rocks */}
      <path d="M0 170 C 30 146, 78 140, 120 150 S 182 152, 200 150 L200 170Z" class="pk-field" />
      <polygon points="150,156 157,150 164,156" class="pk-rock" />
      <polygon points="32,160 38,155 43,160" class="pk-rock" />
      {/* one fresh line */}
      <path d="M70 143 q 10 5 0 9 q -10 4 2 8 q 10 4 2 10" class="pk-track" />
      {/* a few flakes */}
      <g class="pk-flakes">
        <circle cx="30" cy="40" r="1.6" /><circle cx="60" cy="22" r="1.2" /><circle cx="128" cy="12" r="1.4" />
        <circle cx="180" cy="70" r="1.2" /><circle cx="16" cy="88" r="1.3" /><circle cx="186" cy="110" r="1.5" />
      </g>
    </svg>
  );
}
