/** Layered mountain band at the top of each card; `seed` varies the ridgeline. */
export function Band({ num, region, seed }: { num?: number; region: string; seed: number }) {
  const ridge = (a: number, b: number) => {
    let d = "M0 150 ";
    for (let x = 0; x <= 400; x += 40) {
      const y = a + Math.sin((x + seed * 37) / b) * 22 + Math.cos((x * 1.7 + seed * 53) / b) * 14;
      d += `L${x} ${y.toFixed(1)} `;
    }
    return d + "L400 150Z";
  };
  const gid = `sky${seed}`;
  return (
    <div class="band">
      <svg viewBox="0 0 400 150" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6fc4" /><stop offset="1" stop-color="#7fb4e6" /></linearGradient></defs>
        <rect width="400" height="150" fill={`url(#${gid})`} />
        <path d={ridge(60, 30)} fill="#c8ddf2" /><path d={ridge(88, 24)} fill="#e9f2fb" /><path d={ridge(118, 40)} fill="#ffffff" />
        <path d="M300 40 l28 40 h-56z" fill="#0f3e6e" opacity=".55" /><path d="M300 40 l9 13 h-18z" fill="#fff" />
      </svg>
      {num ? <span class="num">{num}</span> : null}
      {region ? <span class="region">{region}</span> : null}
    </div>
  );
}
