/**
 * Opening animation: "untracked." fills the screen, then shrinks into the header.
 * Purely decorative. It never blocks taps, skips itself under reduced motion,
 * and removes itself after a hard time limit no matter what.
 */
export function playSplash(): void {
  try {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = document.querySelector<HTMLElement>("header h1");
    if (!target || typeof target.animate !== "function") return;

    const veil = document.createElement("div");
    veil.className = "splash";
    veil.setAttribute("aria-hidden", "true");
    const word = document.createElement("span");
    word.className = "splash-word";
    word.innerHTML = "untracked<span>.</span>";
    veil.appendChild(word);
    document.body.appendChild(veil);
    target.style.visibility = "hidden";

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      target.style.visibility = "";
      veil.remove();
    };
    setTimeout(finish, 2600);

    const fit = () => { word.style.fontSize = `${Math.min(innerWidth * 0.84, 560) / 5.2}px`; };
    fit();

    setTimeout(() => {
      try {
        if (done) return;
        fit();
        const from = word.getBoundingClientRect();
        const to = target.getBoundingClientRect();
        if (!from.width || !to.width) return finish();
        const s = to.width / from.width;
        const dx = to.left - from.left, dy = to.top - from.top;
        const ease = "cubic-bezier(.7,0,.2,1)";
        word.animate(
          [{ transform: "none" }, { transform: `translate(${dx}px,${dy}px) scale(${s})` }],
          { duration: 700, easing: ease, fill: "forwards" },
        );
        veil.animate([{ backgroundColor: getComputedStyle(veil).backgroundColor }, { backgroundColor: "transparent" }],
          { duration: 500, delay: 250, easing: "ease-out", fill: "forwards" }).finished.then(() => setTimeout(finish, 0), finish);
      } catch { finish(); }
    }, 450);
  } catch {
    document.querySelector<HTMLElement>("header h1")?.style.removeProperty("visibility");
    document.querySelector(".splash")?.remove();
  }
}
