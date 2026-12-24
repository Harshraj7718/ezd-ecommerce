/* Christmas and New Year dressing for the whole site.
   The end date is in the <head> of index.html. After it, the class "festive" is not set and nothing here runs.
   See it any time with ?festive=on, or see the normal site with ?festive=off at the end of the address. */
(function () {
  const root = document.documentElement, D = window.EZD;
  if (!root.classList.contains("festive")) return;
  D.festive = true;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];
  const NY = new Date(2027, 0, 1), END = window.FESTIVE_END || Infinity;
  const COLORS = ["#FF3A24", "#FFC24A", "#FFFFFF", "#3FD98A"];
  const make = (cls, html = "", tag = "div") => { const e = document.createElement(tag); e.className = "fx " + cls; e.setAttribute("aria-hidden", "true"); e.innerHTML = html; return e; };

  // Things only move while they are on screen
  const watch = window.IntersectionObserver ? new IntersectionObserver((es) => es.forEach((e) => { e.target.classList.toggle("live", e.isIntersecting); if (e.target.wake) e.target.wake(e.isIntersecting); }), { rootMargin: "80px" }) : null;
  const live = (e) => { if (watch) watch.observe(e); else e.classList.add("live"); };

  /* ---------- strings of lights and fir garlands ---------- */
  const strings = [];
  function hang(host, fir) {
    const box = make(fir ? "string fir" : "string"); host.append(box); live(box);
    const draw = () => {
      const w = box.clientWidth; if (!w || w === box.w) return; box.w = w;
      const n = Math.max(3, Math.round(w / (w < 700 ? 124 : 210))), s = w / n, sag = w < 700 ? 17 : 26, per = w < 700 ? 4 : 6;
      let d = "M0 3", bulbs = "", c = 0;
      for (let i = 0; i < n; i++) {
        d += `Q${(i + .5) * s} ${3 + sag * 2} ${(i + 1) * s} 3`;
        for (let j = 0; j < per; j++) {
          const t = (j + .5) / per, x = (i + t) * s, y = 3 + 4 * sag * t * (1 - t), a = (1 - 2 * t) * sag * 1.6, col = COLORS[c % 4];
          bulbs += fir ? `<g class="b t${c % 5}" fill="${col}" transform="translate(${x.toFixed(1)} ${(y + 3).toFixed(1)})"><circle r="9" opacity=".25"/><circle r="3.4"/></g>`
            : `<g class="b t${c % 5}" fill="${col}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-a * .5).toFixed(1)})"><circle cy="10" r="13" opacity=".2"/><rect x="-2.4" y="0" width="4.8" height="5" rx="1" fill="#8B8480"/><path d="M-3.600 5h7.200c2 6-.6 12.500-3.600 13.500-3-1-5.600-7.500-3.600-13.500z"/><path d="M-1.300 8c-.8 2.500-.4 5 .4 6.500" stroke="#fff" stroke-opacity=".8" stroke-width="1.200" fill="none"/></g>`;
          c++;
        }
      }
      const bows = fir ? Array.from({ length: n + 1 }, (_, i) => `<g transform="translate(${i * s} 5)"><path d="M0 4C-16-9-21 12 0 5 21 12 16-9 0 4z" fill="#E51806"/><path d="M-1 5l-7 15 6-3 2-9 2 9 6 3-7-15z" fill="#B80F02"/><circle cy="4.500" r="3.500" fill="#FFC24A"/></g>`).join("") : "";
      box.innerHTML = `<svg width="${w}" height="66">${fir ? `<path class="f1" d="${d}"/><path class="f2" d="${d}"/><path class="f3" d="${d}"/>` : `<path class="wire" d="${d}"/>`}${bulbs}${bows}</svg>`;
    };
    strings.push(draw); draw();
  }
  addEventListener("resize", () => strings.forEach((f) => f()));

  /* ---------- hanging ornaments ---------- */
  const flake = [0, 60, 120, 180, 240, 300].map((a) => `<path transform="rotate(${a})" d="M0 0V-22M0-9l-6-6M0-9l6-6M0-16l-5-5M0-16l5-5"/>`).join("");
  const art = {
    star: `<path fill="url(#fx-gold)" d="M0-24 6-8 23-7 10 4 14 21 0 11-14 21-10 4-23-7-6-8z"/><path fill="#fff" opacity=".35" d="M0-24 6-8 0 11z"/>`,
    flake: `<g fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round">${flake}</g>`,
    bell: `<path fill="url(#fx-gold)" d="M0-22c11 0 14 9 15 20 .6 8 3 11 6 14H-21c3-3 5.400-6 6-14 1-11 4-20 15-20z"/><circle cy="16" r="5" fill="#B9741B"/><path d="M-8-10c-2 5-2 10-3 15" stroke="#fff" stroke-opacity=".6" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M0-22c-13-10-17 8 0 3 17 5 13-13 0-3z" fill="#FFF1E6"/>`,
    gift: `<rect x="-19" y="-12" width="38" height="32" rx="4" fill="url(#fx-red)"/><rect x="-22" y="-16" width="44" height="10" rx="3" fill="#FF4A33"/><path d="M-4-16h8v36h-8z" fill="#FFF1E6"/><path d="M0-17C-17-32-22-10 0-16 22-10 17-32 0-17z" fill="#FFF1E6"/>`,
    cane: `<g fill="none" stroke-linecap="round" stroke-width="9"><path stroke="#fff" d="M8 22V-8c0-16-20-16-20 0v3"/><path stroke="#F0200C" stroke-dasharray="6 7" stroke-linecap="butt" d="M8 22V-8c0-16-20-16-20 0v3"/></g>`,
    ball: `<circle r="19" fill="url(#fx-red)"/><path d="M-18-3q18 9 36 0M-18 5q18 9 36 0" stroke="#FFC24A" stroke-width="2.400" fill="none"/><ellipse cx="-7" cy="-9" rx="5" ry="3.500" fill="#fff" opacity=".7" transform="rotate(-35 -7 -9)"/><rect x="-5" y="-24" width="10" height="7" rx="2" fill="url(#fx-gold)"/>`
  };
  const defs = make("fx-paint", `<svg width="0" height="0"><defs><linearGradient id="fx-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFF0B8"/><stop offset=".45" stop-color="#FFC24A"/><stop offset="1" stop-color="#B8701A"/></linearGradient><radialGradient id="fx-red" cx=".34" cy=".28" r=".85"><stop stop-color="#FF7A62"/><stop offset=".45" stop-color="#E51806"/><stop offset="1" stop-color="#7A0A00"/></radialGradient></defs></svg>`);
  document.body.append(defs);

  const hero = $(".hero"), final = $(".final");
  hang(hero);
  hero.append(make("toys", ["star", "ball", "flake", "bell", "cane", "gift"].map((k, i) => `<i class="toy t${i}"><svg viewBox="-26 -30 52 56">${art[k]}</svg></i>`).join("")));
  live($(".toys"));

  /* ---------- greeting and countdown ---------- */
  const now = () => new Date();
  const greet = () => now() >= NY ? "Happy New Year 2027" : now() < new Date(2026, 11, 27) ? "Merry Christmas" : "Happy holidays";
  D.greeting = greet;
  const count = document.createElement("div"); count.className = "fx ny";
  count.innerHTML = `<b></b><div><p>New Year 2027 starts in</p><ul role="timer" aria-label="Time to New Year 2027">${["days", "hours", "minutes", "seconds"].map((n) => `<li><strong>00</strong><span>${n}</span></li>`).join("")}</ul></div>`;
  $(".wrap", hero).append(count);
  const cells = $$("strong", count); let party = null, was = now() >= NY;
  function second() {
    if (Date.now() >= END) { root.classList.remove("festive"); D.festive = false; clearInterval(timer); return; }
    $("b", count).textContent = greet();
    const left = Math.max(0, Math.floor((NY - now()) / 1000));
    [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].forEach((v, i) => { const t = String(v).padStart(2, "0"); if (cells[i].textContent !== t) { cells[i].textContent = t; if (!calm) cells[i].animate([{ transform: "translateY(-30%)", opacity: .2 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" }); } });
    count.classList.toggle("done", !left);
    if (!left && !party) party = fireworks(hero, was ? 1 : 2.4); // midnight
  }
  const say = $("#announce p"); if (say) say.prepend(`${greet()}! `);

  /* ---------- snow, only behind the text ---------- */
  function sky(host, step) {
    const c = make("sky", "", "canvas"); host.classList.add("fx-host"); host.append(c);
    const pen = c.getContext("2d"); let raf = 0, last = 0, on = false;
    const size = () => { const w = host.clientWidth, h = host.clientHeight; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; return true; } };
    const frame = (n) => { const dt = Math.min(.05, (n - last) / 1000 || .016); last = n; size(); pen.clearRect(0, 0, c.width, c.height); step(pen, c.width, c.height, dt, n / 1000); if (on && !calm && root.classList.contains("festive")) raf = requestAnimationFrame(frame); };
    c.wake = (v) => { if (v === on) return; on = v; cancelAnimationFrame(raf); if (v) raf = requestAnimationFrame(frame); };
    if (watch) watch.observe(c); else c.wake(true);
  }
  // Six-armed crystals, drawn once and stamped many times
  const stamp = (color) => { const c = document.createElement("canvas"); c.width = c.height = 48; const p = c.getContext("2d"); p.translate(24, 24); p.strokeStyle = color; p.lineWidth = 2.200; p.lineCap = "round"; for (let i = 0; i < 6; i++) { p.rotate(Math.PI / 3); p.beginPath(); p.moveTo(0, 0); p.lineTo(0, -21); p.moveTo(0, -9); p.lineTo(-5, -15); p.moveTo(0, -9); p.lineTo(5, -15); p.moveTo(0, -15); p.lineTo(-4, -20); p.moveTo(0, -15); p.lineTo(4, -20); p.stroke(); } return c; };
  const white = stamp("#fff"), cold = stamp("#8FA6BD");
  function snow(host, dark, dense = 1) {
    let flakes = [];
    sky(host, (pen, w, h, dt, t) => {
      const n = Math.min(120, Math.round(w * Math.min(h, 900) / 11000 * dense));
      while (flakes.length < n) { const z = Math.random(); flakes.push({ x: rnd(0, w), y: rnd(-20, h), z, r: 1 + z * z * 8, v: 18 + z * 46, s: rnd(.4, 1.4), p: rnd(0, 6), a: rnd(0, 6) }); }
      flakes.length = n;
      const pic = dark || root.dataset.theme !== "light" ? white : cold;
      flakes.forEach((f) => {
        f.y += f.v * dt; f.x += Math.sin(t * f.s + f.p) * 12 * dt + 5 * dt; f.a += f.s * .5 * dt;
        if (f.y > h + 12) { f.y = -12; f.x = rnd(0, w); } if (f.x > w + 12) f.x = -12;
        pen.globalAlpha = .28 + f.z * .5;
        if (f.r < 3) { pen.fillStyle = pic === white ? "#fff" : "#8FA6BD"; pen.beginPath(); pen.arc(f.x, f.y, f.r * .8, 0, 7); pen.fill(); }
        else { pen.save(); pen.translate(f.x, f.y); pen.rotate(f.a); pen.drawImage(pic, -f.r, -f.r, f.r * 2, f.r * 2); pen.restore(); }
      });
      pen.globalAlpha = 1;
    });
  }

  /* ---------- fireworks ---------- */
  function fireworks(host, power = 1) {
    let rockets = [], sparks = [], next = .2;
    sky(host, (pen, w, h, dt) => {
      if ((next -= dt) < 0) { next = rnd(.5, 1.3) / power; const side = Math.random() < .5; rockets.push({ x: w * (side ? rnd(.05, .3) : rnd(.7, .95)), y: h, to: h * rnd(.14, .5), c: pick(["#FFD27A", "#FFFFFF", "#FF8A5C", "#FFC24A", "#8CF0BE"]) }); }
      pen.lineCap = "round";
      rockets = rockets.filter((r) => {
        const v = Math.max(120, (r.y - r.to) * 2.4); r.y -= v * dt;
        pen.globalAlpha = .9; pen.strokeStyle = r.c; pen.lineWidth = 2; pen.beginPath(); pen.moveTo(r.x, r.y); pen.lineTo(r.x, r.y + v * .06); pen.stroke();
        if (r.y > r.to + 4) return true;
        const n = w < 700 ? 34 : 58, big = w < 700 ? rnd(90, 150) : rnd(170, 290), ring = Math.random() < .35;
        for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-.05, .05), s = big * (ring ? 1 : rnd(.35, 1)); sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, a: 1, d: rnd(.9, 1.7), c: Math.random() < .2 ? "#fff" : r.c }); }
        return false;
      });
      sparks = sparks.filter((s) => (s.a -= dt / s.d) > 0);
      sparks.forEach((s) => {
        s.vx *= 1 - 1.7 * dt; s.vy = s.vy * (1 - 1.7 * dt) + 46 * dt; const x = s.x, y = s.y; s.x += s.vx * dt; s.y += s.vy * dt;
        pen.globalAlpha = s.a * (s.a < .4 ? rnd(.4, 1) : 1); pen.strokeStyle = s.c; pen.lineWidth = .8 + s.a * 1.8; pen.beginPath(); pen.moveTo(s.x, s.y); pen.lineTo(x - s.vx * .025, y - s.vy * .025); pen.stroke();
      });
      pen.globalAlpha = 1;
    });
    return true;
  }
  snow(hero, true); snow($(".state-pin"), false, .8); snow($("#shops"), true, .9); snow($(".foot"), false, .8);
  fireworks(final);
  const timer = setInterval(second, 1000); second();

  /* ---------- see-through photos behind the sections: tree, presents and 2027 ----------
     place: section, picture, left % of the middle, top % (or "end" for the bottom), width on a computer, width on a phone, tilt */
  const SEE = [
    [".hero", "tree", 14, "end", 330, 0, 0], [".hero", "tree", 86, "end", 330, 230, 0],
    [".band:not([id])", "gift", 96, 4, 220, 0, 10],
    ["#products", "tree", 82, 0, 430, 210, 0], ["#products", "gift", 3, 34, 240, 150, -12], ["#products", "2027", 62, "end", 760, 0, 0], ["#products", "2027", 74, "end", 0, 170, 0], ["#products", "gift", 97, 70, 260, 160, 10], ["#products", "tree", 10, "end", 420, 230, 0],
    ["#shops", "tree", 7, 3, 330, 170, 0], ["#shops", "tree", 93, 3, 330, 170, 0],
    ["#compare", "2027", 76, 6, 560, 0, 0], ["#compare", "gift", 0, "end", 200, 0, -10],
    ["#how", "gift", 92, "end", 260, 170, 9],
    ["#order", "tree", 85, 1, 400, 180, 0], ["#order", "gift", 5, 58, 230, 140, -10],
    ["#faq", "tree", 16, "end", 420, 240, 0], ["#faq", "2027", 21, 30, 400, 0, 0],
    [".final", "gift", 9, "end", 210, 0, -8], [".final", "gift", 91, "end", 210, 130, 8],
    [".foot", "tree", 90, 6, 330, 190, 0]
  ];
  const photo = { tree: [697, 699], gift: [440, 514] };
  SEE.forEach(([s, what, x, y, w, m, tilt], i) => {
    const host = $(s); if (!host) return;
    host.classList.add("fx-host");
    const e = make(`see see-${what === "2027" ? "year" : what}${m ? "" : " wide-only"}${w ? "" : " phone-only"}`, what === "2027" ? "<b>2027</b>" : `<img src="assets/img/xmas-${what}.webp" width="${photo[what][0]}" height="${photo[what][1]}" alt="" loading="lazy" decoding="async">`);
    e.style.cssText = `--x:${x}%;--w:${w}px;--m:${m}px;--r:${tilt}deg;${y === "end" ? "bottom:0" : `top:${y}%`};--d:${-i * 1.7}s`;
    host.append(e); live(e);
  });

  /* ---------- "What do we actually do?": Happy New Year 2027, the 0 is a working clock ---------- */
  const what = $(".band:not([id]) .pin-head");
  if (what) {
    const ray = (n, a, b) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.2832; return `M${(Math.cos(t) * a).toFixed(1)} ${(Math.sin(t) * a).toFixed(1)}L${(Math.cos(t) * b).toFixed(1)} ${(Math.sin(t) * b).toFixed(1)}`; }).join("");
    const ticks = Array.from({ length: 12 }, (_, i) => `<path d="M50 ${i % 3 ? 14 : 13}V${i % 3 ? 18 : 22}" transform="rotate(${i * 30} 50 50)"/>`).join("");
    const card = make("hny", `<span class="hny-top">Happy New Year</span><span class="hny-num">2<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43"/>${ticks}<path class="hh" d="M50 53V31"/><path class="mm" d="M50 55V21"/><path class="ss" d="M50 59V17"/><circle class="nub" cx="50" cy="50" r="3.4"/></svg>27</span>${[0, 1, 2, 3].map((i) => `<svg class="pop p${i}" viewBox="-50 -50 100 100"><path d="${ray(14, 20, 44)}"/><path d="${ray(8, 9, 17)}"/></svg>`).join("")}`);
    card.removeAttribute("aria-hidden"); card.setAttribute("role", "img"); card.setAttribute("aria-label", "Happy New Year 2027");
    what.append(card); live(card);
    const [hh, mm, ss] = [".hh", ".mm", ".ss"].map((s) => $(s, card));
    const tick = () => { const d = now(), m = d.getMinutes() + d.getSeconds() / 60; hh.style.transform = `rotate(${(d.getHours() % 12 + m / 60) * 30}deg)`; mm.style.transform = `rotate(${m * 6}deg)`; ss.style.transform = `rotate(${d.getSeconds() * 6}deg)`; };
    tick(); setInterval(tick, 1000);
  }

  /* ---------- section tops, snow on the cards ---------- */
  [["#products", 1], ["#compare", 0], ["#order", 1], ["#faq", 0]].forEach(([s, fir]) => { const e = $(s); if (e) { e.classList.add("fx-host"); hang(e, fir); } });
  hang(final);
  const cap = `<svg viewBox="0 0 300 26" preserveAspectRatio="none"><path fill="#fff" d="M3 13C0 5 12 3 26 5 48 0 76 2 98 4c26-4 60-4 84 0 30-4 62-3 90 1 16-2 28 1 25 8-2 7-12 7-17 3-6-4-12-1-16 4-5 7-15 6-19 0-5-7-14-7-24-5-9 2-13 2-18 7-6 5-15 3-18-3-5-6-20-5-32-4-10 1-13 8-22 7-9 0-11-8-20-9-12-1-19 3-26 7-7 5-16 2-19-3-5-6-16-6-26-4-9 2-10 6-18 6-9 1-13-6-19-6-6 1-17 5-20-1z"/><path fill="#C9D6E6" opacity=".6" d="M10 12c40-5 90-4 140-4s100 0 140 4c-40-1-90-1-140-1s-100 0-140 1z"/></svg>`;
  $$(".neon, .def").forEach((e, i) => { const c = make("snowcap", cap); if (i % 2) c.classList.add("flip"); e.append(c); });

  /* ---------- Santa's sleigh over the neon street ---------- */
  const deer = `<path d="M8 40c14-7 27-6 38-4 7 0 9-7 12-15 2-6 9-7 13-2l8 5-3 4-9 0c-3 4-3 11-7 17-3 5-9 6-15 6-12-1-22-1-30 2-7-2-10-8-7-13zM8 40l-6-5"/><path d="M53 49l13 3 3 9M47 50l9 9-3 8M15 51L3 57l-3 9M20 52l-7 10-10 3"/><path class="w" d="M62 18c-2-7-8-9-13-9M57 11c1-4 0-7-2-9M66 17c0-7 5-10 9-11M68 10c-1-4 0-7 2-8"/>`;
  const sleigh = `<path class="r" d="M10 60C2 36 4 24 14 20c4 14 12 18 24 18h26c10 0 13-8 14-18 12 2 14 16 8 28-3 8-8 12-16 12z"/><path class="g" d="M0 76h84c14 0 20-6 18-14M22 60v16M66 60v16"/><path class="g" d="M16 36C10 14 22 2 34 6c10 3 12 16 9 32"/><path class="w" d="M26 6c-4-6 4-10 8-5 5-4 11 1 6 6"/><path class="r" d="M50 38c-2-12 4-18 12-18s13 7 12 18M56 6c3-9 14-10 17-1l2 5"/><circle class="w" cx="64" cy="13" r="6.500"/><path class="w" d="M58 16c1 9 11 9 13 0M55 7h19"/><circle class="w" cx="77" cy="12" r="2.500"/>`;
  const ride = make("sleigh", `<div><svg viewBox="-6 -8 480 92"><g class="g dust"><path d="M-2 40l1 0M-1 58l1 0"/></g><g transform="translate(6 2)">${sleigh}</g>${[150, 256, 362].map((x, i) => `<g class="b deer d${i}" transform="translate(${x} 8)"><g>${deer}${i === 2 ? '<circle class="nose" cx="80" cy="25" r="3.500"/>' : ""}</g></g>`).join("")}<path class="w thin" d="M80 36C110 48 130 50 158 46M208 44h48M314 44h50"/></svg></div>`);
  $("#street").before(ride); live(ride);

  /* ---------- neon tree with presents, in "how it works" ---------- */
  const lampsAt = [[100, 74], [82, 100], [118, 104], [70, 132], [102, 134], [132, 138], [56, 170], [90, 172], [122, 170], [148, 176], [100, 104]];
  const tree = make("tree", `<svg viewBox="0 0 200 262"><g class="n"><path d="M100 40C92 58 78 72 64 82c8 3 12 2 18 0-8 18-22 32-38 42 9 3 16 2 22 0-9 20-24 36-44 48 26 10 52 13 78 13s52-3 78-13c-20-12-35-28-44-48 6 2 13 3 22 0-16-10-30-24-38-42 6 2 10 3 18 0-14-10-28-24-36-42z"/><path class="gold" d="M74 84c20 10 34 8 48-2M56 126c30 14 58 12 86-3M36 172c44 14 90 13 128-1"/><path class="wh" d="M90 185v20h20v-20"/></g><path class="top" fill="url(#fx-gold)" d="M100 8l6 15 16 1-12 10 4 16-14-9-14 9 4-16-12-10 16-1z"/>${lampsAt.map(([x, y], i) => `<g class="b t${i % 5}" fill="${COLORS[i % 4]}"><circle cx="${x}" cy="${y}" r="9" opacity=".28"/><circle cx="${x}" cy="${y}" r="3.800"/></g>`).join("")}<g transform="translate(46 226) scale(1.200)">${art.gift}</g><g transform="translate(150 230) scale(.95)">${art.gift}</g><g transform="translate(103 232) scale(.8)">${art.gift}</g><path d="M6 252h188" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`);
  $("#how .pin-head").append(tree); live(tree);

  /* ---------- Santa hats on the logo ---------- */
  $$(".brand .logo").forEach((i) => { const h = make("hat", `<svg viewBox="0 0 40 30"><path fill="#E51806" stroke="#8E0C00" d="M6 22C8 8 18 1 28 5c6 3 8 8 8 13-3-4-6-5-9-4 1 3 2 5 2 8z"/><rect x="2" y="19" width="30" height="9" rx="4.500" fill="#fff"/><circle cx="36" cy="19" r="4" fill="#fff"/></svg>`, "span"); i.parentNode.classList.add("hatted"); i.after(h); });

  /* ---------- gold stars when something goes into the order ---------- */
  const starPath = "M0-9 2.500-3 9-2.500 4 1.500 5.500 8 0 4.500-5.500 8-4 1.500-9-2.500-2.500-3z";
  if (!calm) document.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || !D.cart) return;
    const before = D.cart().length;
    setTimeout(() => {
      if (D.cart().length <= before) return;
      const r = b.getBoundingClientRect(), box = make("burst"); box.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`; document.body.append(box);
      for (let i = 0; i < 18; i++) {
        const a = rnd(0, 6.283), d = rnd(50, 130), s = document.createElement("i");
        s.innerHTML = `<svg viewBox="-12 -12 24 24" width="${rnd(10, 20)}">${i % 3 ? `<path fill="${pick(["#FFC24A", "#FFE6A8", "#FF3A24"])}" d="${starPath}"/>` : `<g transform="scale(.5)" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round">${flake}</g>`}</svg>`;
        box.append(s);
        s.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 30}px) scale(1) rotate(${rnd(-200, 200)}deg)`, opacity: 1, offset: .55 }, { transform: `translate(${Math.cos(a) * d * 1.15}px,${Math.sin(a) * d + 70}px) scale(.5) rotate(${rnd(-360, 360)}deg)`, opacity: 0 }], { duration: rnd(900, 1500), easing: "cubic-bezier(.15,.7,.3,1)", fill: "forwards" });
      }
      setTimeout(() => box.remove(), 1600);
    });
  }, true);
})();
