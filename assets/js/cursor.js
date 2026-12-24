/* Mouse effect: a drop of clear glass follows the pointer and bends what is under it,
   with a short neon streak behind. The normal pointer stays, so nothing gets harder to use.
   Only for a real mouse, and off when the visitor prefers less motion. */
(function () {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ring = document.createElement("div"), line = document.createElement("canvas");
  ring.className = "cursor"; line.className = "streak";
  [ring, line].forEach((el) => { el.setAttribute("aria-hidden", "true"); document.body.append(el); });
  const pen = line.getContext("2d"), LIFE = 260;
  const snow = []; // small snowflakes behind the pointer, in the Christmas and New Year days
  let mx = 0, my = 0, x = 0, y = 0, vx = 0, vy = 0, size = 0, aim = 1, down = false, seen = false, path = [], raf = 0, last = 0;

  function tick(now) {
    const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
    vx += ((mx - x) * 420 - vx * 30) * dt; vy += ((my - y) * 420 - vy * 30) * dt;
    x += vx * dt; y += vy * dt;
    size += ((seen ? aim * (down ? .78 : 1) : 0) - size) * Math.min(1, dt * 13);
    // The drop stretches in the direction it moves, like water
    const pull = Math.min(.34, Math.hypot(vx, vy) / 3600), turn = Math.atan2(vy, vx);
    ring.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(3)}rad) scale(${(size * (1 + pull)).toFixed(3)},${(size * (1 - pull * .7)).toFixed(3)}) rotate(${(-turn).toFixed(3)}rad)`;

    if (line.width !== innerWidth || line.height !== innerHeight) { line.width = innerWidth; line.height = innerHeight; }
    pen.clearRect(0, 0, line.width, line.height);
    path = path.filter((p) => now - p.t < LIFE);
    pen.lineCap = "round"; pen.shadowColor = "#FF2E17"; pen.shadowBlur = 12;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], k = Math.max(0, 1 - (now - b.t) / LIFE);
      pen.globalAlpha = k * .85; pen.lineWidth = .4 + k * 2.8;
      pen.strokeStyle = k > .72 ? "#FFE3CF" : k > .4 ? "#FF8A3A" : "#FF2E17";
      pen.beginPath(); pen.moveTo(a.x, a.y); pen.lineTo(b.x, b.y); pen.stroke();
    }
    for (let i = snow.length; i--;) {
      const f = snow[i], k = 1 - (now - f.t) / 1100; if (k <= 0) { snow.splice(i, 1); continue; }
      f.y += 34 * dt; f.x += Math.sin(now / 260 + f.r) * 14 * dt;
      pen.shadowBlur = 6; pen.globalAlpha = Math.min(1, k * 1.4); pen.strokeStyle = document.documentElement.dataset.theme === "light" ? "#6F8AA6" : "#fff"; pen.lineWidth = 1.3;
      pen.beginPath(); for (let a = 0; a < 3; a++) { const c = Math.cos(f.r + a * 1.047 + k) * f.s, s = Math.sin(f.r + a * 1.047 + k) * f.s; pen.moveTo(f.x - c, f.y - s); pen.lineTo(f.x + c, f.y + s); } pen.stroke();
    }
    pen.globalAlpha = 1;
    const moving = path.length || snow.length || Math.abs(mx - x) + Math.abs(my - y) + Math.abs(vx) + Math.abs(vy) > .6 || Math.abs((seen ? aim * (down ? .78 : 1) : 0) - size) > .004;
    raf = moving ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    mx = e.clientX; my = e.clientY;
    if (!seen) { seen = true; x = mx; y = my; }
    path.push({ x: mx, y: my, t: performance.now() });
    if (window.EZD.festive && snow.length < 36 && Math.random() < .3) snow.push({ x: mx, y: my, t: performance.now(), r: Math.random() * 6, s: 3 + Math.random() * 4 });
    const on = e.target.closest ? e.target : document.body;
    const text = on.closest("input:not([type=range]):not([type=checkbox]), textarea"), press = on.closest("a, button, summary, label, input[type=range]");
    aim = text ? .4 : press ? 1.4 : 1;
    ring.classList.toggle("hot", !!press && !text);
    wake();
  }, { passive: true });
  addEventListener("pointerdown", () => { down = true; wake(); }, { passive: true });
  addEventListener("pointerup", () => { down = false; wake(); }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { seen = false; wake(); });
})();
