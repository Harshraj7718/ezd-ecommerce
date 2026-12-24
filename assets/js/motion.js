/* 1. Liquid glass: the demo windows and the play buttons bend what is behind them.
   2. Smooth scrolling by Lenis (https://lenis.dev, MIT licence).
   3. Text that moves with the scroll in four sections.
   With "reduce motion" on, parts 2 and 3 stay off and the page is a normal, still page.
   Without internet, Lenis does not load and the page scrolls the usual way. */
(function () {
  const D = window.EZD, root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const span = (x, a, b) => clamp((x - a) / (b - a));
  const out = (x) => 1 - Math.pow(1 - x, 3);
  const inOut = (x) => x * x * (3 - 2 * x);

  /* ---------- 1. liquid glass ---------- */
  // Only Chromium browsers can bend a backdrop. Others keep the blurred glass from the CSS.
  const chromium = navigator.userAgentData && navigator.userAgentData.brands.some((b) => b.brand === "Chromium");
  if (chromium) {
    document.body.insertAdjacentHTML("beforeend", '<svg id="lenses" width="0" height="0" style="position:absolute" aria-hidden="true"></svg>');
    const box = $("#lenses"), made = {};
    // Makes a bending filter for a rounded box: w x h, corner r, bent rim, strength
    const lens = (id, w, h, r, rim, scale, soft) => {
      if (made[id]) return id;
      made[id] = 1;
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const g = c.getContext("2d"), img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        // Distance to the edge of the box, and the direction towards it
        const px = x + .5 - w / 2, py = y + .5 - h / 2;
        const qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
        const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
        const depth = r - len - Math.min(Math.max(qx, qy), 0);
        const nx = len ? ox / len : +(qx > qy), ny = len ? oy / len : +(qy >= qx);
        const bend = Math.pow(clamp(1 - depth / rim), 2), i = (y * w + x) * 4;
        img.data[i] = 128 - Math.sign(px) * nx * bend * 127;
        img.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
        img.data[i + 2] = 128; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      box.insertAdjacentHTML("beforeend", `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="map"/><feGaussianBlur in="SourceGraphic" stdDeviation="${soft}" result="soft"/><feDisplacementMap in="soft" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
      return id;
    };
    lens("lens", 44, 44, 22, 15, 34, .6);
    root.classList.add("bends");

    // The demo: app windows, the video bar and the sliding lens are all real glass over the light.
    // Phones keep the simple blurred glass, which is lighter to draw.
    D.glass = (area) => {
      if (innerWidth < 700) return;
      $$(".win, .phone, .controls, .wipe > i, .beam", area).forEach((el) => {
        const w = el.offsetWidth, h = el.offsetHeight, bar = el.matches(".wipe > i, .beam");
        if (!w || !h) return;
        const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
        const id = lens(`g-${w}-${h}-${Math.round(r)}`, w, h, r, bar ? 24 : Math.min(40, h / 2), bar ? 60 : 96, bar ? .4 : 3.5);
        el.style.backdropFilter = `url(#${id}) ${bar ? "saturate(1.2) brightness(1.12)" : "saturate(1.5) brightness(.6)"}`;
      });
    };
    let later;
    new ResizeObserver(() => { clearTimeout(later); later = setTimeout(() => D.glass($(".stage-box")), 120); }).observe($(".stage-box"));
  }
  // A soft light inside the glass follows the mouse
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => {
    for (let el = e.target.closest && e.target.closest(".btn, .panel, .def, .g-card, .table-box"); el; el = el.parentElement.closest(".panel, .def, .g-card, .table-box")) {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    }
  }, { passive: true });
  if (calm) return;

  /* ---------- 2. Lenis ---------- */
  const s = document.createElement("script");
  s.src = "https://unpkg.com/lenis@1.3.32/dist/lenis.min.js";
  s.integrity = "sha384-RQrdVij4tV17GVCNldm7ZbzebBRU7iihAQXwoA4F85FcNnzI8ONL7CQz4U/GWj1D";
  s.crossOrigin = "anonymous";
  s.onload = () => { D.lenis = new window.Lenis({ autoRaf: true, anchors: true, allowNestedScroll: true, stopInertiaOnNavigate: true }); };
  document.head.append(s);

  /* ---------- 3. text that follows the scroll ---------- */
  root.classList.add("moving");

  // "What do we do": words light up as they are read
  const read = $("#read");
  read.innerHTML = read.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(" ");
  const words = $$("span", read);

  const state = $("#state"), pin = $(".state-pin"), [one, two, big] = $$(".sl"), fill = $(".state-fill");
  const steps = $$(".steps li"), end = $(".final"), ends = $$(".final h2 span");
  let aim = { x: 0, y: 0, tx: 0, ty: 0 };

  // Find the second "l" of "selling": the zoom goes straight through its stem
  function measure() {
    big.style.transform = "none";
    const r = document.createRange(), t = $("b", big).firstChild;
    r.setStart(t, 3); r.setEnd(t, 4);
    const l = r.getBoundingClientRect(), b = big.getBoundingClientRect(), p = pin.getBoundingClientRect();
    aim = { x: l.left + l.width / 2 - b.left, y: l.top + l.height / 2 - b.top, tx: p.left + p.width / 2 - l.left - l.width / 2, ty: p.top + p.height / 2 - l.top - l.height / 2 };
    big.style.transformOrigin = `${aim.x}px ${aim.y}px`;
    move();
  }

  function move() {
    queued = false;
    const vh = innerHeight, vw = root.clientWidth;
    const near = (r) => r.bottom > -vh * .2 && r.top < vh * 1.2;

    let r = read.getBoundingClientRect();
    if (near(r)) {
      const p = span(vh * .88 - r.top, 0, r.height + vh * .3) * words.length;
      words.forEach((w, i) => { w.style.opacity = .24 + .76 * clamp(p - i); });
    }

    r = state.getBoundingClientRect();
    if (near(r)) {
      const come = out(span(vh - r.top, vh * .15, vh)), p = clamp(-r.top / (r.height - vh));
      const go = inOut(span(p, .08, .3)), zoom = span(p, .25, .8); // the first two lines leave before the third one grows
      one.style.transform = `translateX(${(-(1 - come) * .5 - go * 1.1) * vw}px)`;
      two.style.transform = `translateX(${((1 - come) * .5 + go * 1.1) * vw}px)`;
      const c = inOut(span(p, .22, .5));
      big.style.transform = `translate(${aim.tx * c}px, ${aim.ty * c}px) scale(${Math.exp(zoom * zoom * Math.log(150))})`;
      fill.style.opacity = span(p, .7, .8);
      fill.firstElementChild.style.transform = `translateY(${(1 - out(span(p, .76, .92))) * 60}px)`;
      fill.firstElementChild.style.opacity = span(p, .78, .88);
    }

    steps.forEach((li) => { li.classList.toggle("lit", li.getBoundingClientRect().top < vh * .68); });

    r = end.getBoundingClientRect();
    if (near(r)) {
      const p = 1 - out(span(vh - r.top, vh * .1, Math.min(vh * .85, r.height)));
      ends.forEach((e, i) => { e.style.transform = `translateX(${(i ? 1 : -1) * p * vw * .32}px)`; });
    }
  }

  let queued = false;
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(move); } }, { passive: true });
  addEventListener("resize", measure);
  if (document.fonts) document.fonts.ready.then(measure);
  measure();
})();
