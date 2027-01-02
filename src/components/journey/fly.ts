/** The words leave the paper one by one and fall into the line. */
export function fly(box: HTMLTextAreaElement): Promise<void> {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  const at = box.getBoundingClientRect();
  if (at.bottom < 0 || at.top > window.innerHeight) return Promise.resolve();
  const line = document.getElementById("line-ref")?.getBoundingClientRect().left ?? window.innerWidth - 16;
  const style = getComputedStyle(box);
  // A copy of the box that can be measured word by word.
  const mirror = document.createElement("div");
  mirror.setAttribute("aria-hidden", "true");
  mirror.style.cssText = `position:fixed;left:${at.left}px;top:${at.top}px;width:${at.width}px;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;font:${style.font};line-height:${style.lineHeight};padding:${style.padding};box-sizing:border-box`;
  for (const part of box.value.split(/(\s+)/)) {
    if (/^\s*$/.test(part)) mirror.append(part);
    else {
      const s = document.createElement("span");
      s.textContent = part;
      mirror.append(s);
    }
  }
  document.body.append(mirror);
  const words = [...mirror.querySelectorAll("span")].map((s) => ({ text: s.textContent!, r: s.getBoundingClientRect() })).filter((w) => w.r.top < at.bottom).slice(0, 110);
  mirror.remove();

  const flights = words.map(({ text, r }, n) => {
    const el = document.createElement("span");
    el.textContent = text;
    el.setAttribute("aria-hidden", "true");
    el.className = "flying";
    el.style.cssText = `left:${r.left}px;top:${r.top}px;font:${style.font};line-height:${r.height}px`;
    document.body.append(el);
    const dx = line - r.left - r.width / 2;
    const dy = window.innerHeight * 0.92 - r.top;
    const a = el.animate(
      [
        { transform: "none", color: "#17130e", opacity: 1 },
        { transform: `translate(${dx * 0.04}px, -18px) rotate(7deg)`, color: "#b63f05", opacity: 1, offset: 0.35 },
        { transform: `translate(${dx}px, ${dy}px) rotate(90deg) scale(0.75)`, color: "#ff7a2e", opacity: 0 },
      ],
      { duration: 900, delay: (n / words.length) * 450, easing: "cubic-bezier(0.5, 0, 0.3, 1)", fill: "both" },
    );
    return a.finished.then(() => el.remove(), () => el.remove());
  });
  box.animate([{ opacity: 0.08 }, { opacity: 0.08, offset: 0.75 }, { opacity: 1 }], { duration: 1900 });
  // The page can start moving while the last of them are still falling.
  return Promise.race([Promise.all(flights).then(() => {}), new Promise<void>((done) => setTimeout(done, 1000))]);
}
