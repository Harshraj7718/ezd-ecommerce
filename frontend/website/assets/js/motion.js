// Keep glass effects independent of native scrolling.
(function () {
  const D = window.EZD, root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  /* ---------- liquid glass ---------- */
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
    if ($(".stage-box")) new ResizeObserver(() => { clearTimeout(later); later = setTimeout(() => D.glass($(".stage-box")), 120); }).observe($(".stage-box"));
  }
  // A soft light inside the glass follows the mouse
  if (!calm && matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => {
    for (let el = e.target.closest && e.target.closest(".btn, .panel, .def, .g-card, .table-box"); el; el = el.parentElement.closest(".panel, .def, .g-card, .table-box")) {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    }
  }, { passive: true });
})();
