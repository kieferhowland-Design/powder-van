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
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--sky1)" }} /><stop offset="1" style={{ stopColor: "var(--sky2)" }} /></linearGradient></defs>
        <rect width="400" height="150" fill={`url(#${gid})`} />
        <path d={ridge(60, 30)} style={{ fill: "var(--ridge1)" }} /><path d={ridge(88, 24)} style={{ fill: "var(--ridge2)" }} /><path d={ridge(118, 40)} style={{ fill: "var(--ridge3)" }} />
        <path d="M300 40 l28 40 h-56z" style={{ fill: "var(--peak)" }} opacity=".55" /><path d="M300 40 l9 13 h-18z" style={{ fill: "var(--ridge3)" }} />
      </svg>
      {num ? <span class="num">{num}</span> : null}
      {region ? <span class="region">{region}</span> : null}
    </div>
  );
}
