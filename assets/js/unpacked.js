/* The home badge that says what EzyDhandha is, and the full-screen 3D fly-over it opens.
   Every number and line comes from the product list (data.js). Home page only. */
(() => {
  const D = window.EZD;
  const $ = (s, r = document) => r.querySelector(s);

  // a small banner pinned in the hero picture box; it opens the story
  D.promo = () => `<button type="button" class="ez-mini" data-story aria-haspopup="dialog" aria-label="See what EzyDhandha does: AI agents for your business">
    <span class="ez-card" aria-hidden="true"><span class="ez-say">EzyDhandha sells AI agents for your business.</span>
      <span class="ez-art"><small>EzyDhandha</small><b>AI AGENTS</b><i>UNPACKED</i></span></span>
    <span class="ez-go" aria-hidden="true">Let’s Go <em>›</em></span></button>`;

  // wide screens: the lower part of the hero picture box
  D.promoStrip = () => `<button type="button" class="ez-strip" data-story aria-haspopup="dialog" aria-label="See what EzyDhandha does: AI agents for your business">
    <span class="ez-say" aria-hidden="true">EzyDhandha sells AI agents for your business.</span>
    <span class="ez-art" aria-hidden="true"><small>EzyDhandha</small><b>AI AGENTS</b><i>UNPACKED</i></span>
    <em aria-hidden="true">Let’s Go ›</em></button>`;

  /* ---- the fly-over ----
     One page lying on a bright floor. A single camera glides down it, rises to show all of it,
     then lands the top part as a card under the closing line. Every frame comes from the time t. */
  const businesses = [
    ["ecommerce", "Online shops", "online-shops", "whatsapp-sales"],
    ["restaurant", "Restaurants", "restaurants", "order-taking"],
    ["clinic", "Clinics", "clinics", "missed-call"],
    ["realestate", "Real estate", "real-estate", "flat-shortlist"],
    ["salons", "Salons and gyms", "salons-and-gyms", "chair-booking"],
    ["coaching", "Coaching and tuition", "coaching-and-tuition", "trial-class"]
  ];
  const lines = ["Watch it work,", "then make it yours."];
  const END = 14.5;
  const clamp = v => Math.min(1, Math.max(0, v));
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const step = (t, a, b) => ease((t - a) / (b - a));
  const mix = (a, b, f) => a + (b - a) * f;

  // share of cruising speed at each moment; the page position is its running total
  const speed = [[0, 0], [.6, .5], [1.25, .5], [1.6, 1], [7.3, 1], [8.3, .12], [END, 0]];
  const travelled = [0];
  for (let i = 1; i <= 830; i++) {
    const t = i / 100, k = speed.findIndex(p => p[0] >= t), [a, va] = speed[k - 1], [b, vb] = speed[k];
    travelled.push(travelled[i - 1] + mix(va, vb, (t - a) / (b - a)));
  }
  const share = t => travelled[Math.round(Math.min(8.3, t) * 100)] / travelled[830];

  function layout(narrow) {
    const W = narrow ? 640 : 1100, parts = [];
    const add = (cls, x, y, w, h, html, more = {}) => parts.push({ cls, x, y, w, h, html, lift: 0, stand: 0, ...more });
    const pic = id => `<img src="/assets/img/cards/${id}.jpg" alt="">`;
    const chat = `<div class="fo-screen"><p class="in">2 paneer tikka and 4 butter naan</p><p class="out">Total ₹720. Shall I confirm?</p><p class="in">Yes please</p><p class="out">Order sent to the kitchen.</p></div><small>Sample chat</small>`;
    let y;
    add("fo-pill", narrow ? 40 : 80, 46, 260, 44, "AI agents and automations");
    add("fo-h1", narrow ? 40 : 80, 108, narrow ? 560 : 580, 210, "AI agents that do your repeat work.");
    add("fo-p", narrow ? 40 : 80, 330, 460, 70, "Watch a short demo, add the bots you want and we set them up.");
    const btn = { x: narrow ? 40 : 80, y: 420 };
    add("fo-cta", btn.x, btn.y, 220, 60, `<a href="/bots/">See all bots</a>`, { lift: 22 });
    const phone = narrow ? { x: 170, y: 540 } : { x: 710, y: 56 };
    add("fo-phone", phone.x, phone.y, 300, 560, chat, { lift: 26 });
    add("fo-chip", phone.x - 110, phone.y + 90, 210, 56, "Order confirmed", { lift: 75, stand: 30 });
    add("fo-chip", phone.x + 190, phone.y + 430, 200, 56, "Table booked", { lift: 62, stand: 30 });
    const heroH = narrow ? 1180 : 690;

    y = heroH + 60;
    add("fo-h2", 40, y, W - 80, 70, "What is an AI agent?");
    add("fo-sub", 40, y + 84, W - 80, 70, "A helper that does one repeat job for you: it replies, takes orders, books and follows up.");
    y += 190;
    const shots = [["whatsapp-sales", "Sells on WhatsApp"], ["product-photo", "Makes product photos"], ["appointments", "Books visits"]];
    const sw = narrow ? 180 : 310, gap = (W - 3 * sw) / 4;
    shots.forEach(([id, t], i) => add("fo-shot", gap + i * (sw + gap), y, sw, sw + 56, `${pic(id)}<b>${t}</b>`, { lift: 100 + i % 2 * 30, stand: 46 }));
    add("fo-chip", -40, y + sw * .5, 200, 56, "Reply sent", { lift: 200, stand: 54 });
    add("fo-chip", W - 170, y + sw * .8, 210, 56, "Follow-up done", { lift: 190, stand: 54 });
    y += sw + 150;

    add("fo-h2", 40, y, W - 80, 70, `${D.products.length} bots. ${businesses.length} kinds of business.`);
    y += narrow ? 170 : 110;
    const cols = narrow ? 2 : 3, cw = narrow ? 280 : 320, cg = (W - cols * cw) / (cols + 1), ch = 400;
    businesses.forEach(([key, name, path, id], i) => {
      const p = D.byId(id), n = D.products.filter(x => x.industry === key).length;
      add("fo-biz", cg + i % cols * (cw + cg), y + Math.floor(i / cols) * (ch + 30), cw, ch,
        `<a href="/${path}/">${pic(id)}<small>${name}</small><b>${p.name}</b><span>See ${n} demos</span></a>`, { lift: 34 });
    });
    y += Math.ceil(businesses.length / cols) * (ch + 30) + 90;

    const sample = D.byId("whatsapp-sales"), qw = narrow ? 560 : 780;
    add("fo-story", (W - qw) / 2, y, qw, narrow ? 400 : 300,
      `<h3>${sample.name}</h3><p><b>Before</b>${sample.before}</p><p><b>After</b>${sample.after}</p>`, { lift: 112, stand: 30 });
    y += (narrow ? 400 : 300) + 130;

    add("fo-h2", 40, y, W - 80, 70, "How you get it");
    y += 110;
    const steps = ["Watch a demo", "Add your bots", "Talk to our team", "Pay half to start"];
    const nx = narrow ? 2 : 4, tw = narrow ? 280 : 236, tg = (W - nx * tw) / (nx + 1);
    steps.forEach((t, i) => add("fo-step", tg + i % nx * (tw + tg), y + Math.floor(i / nx) * 190, tw, 160, `<i>${i + 1}</i><b>${t}</b>`, { lift: 30 }));
    y += Math.ceil(steps.length / nx) * 190 + 90;

    add("fo-foot", 0, y, W, 340, `<img src="/assets/logo-full-white.svg" alt="EzyDhandha"><b>Tell us what slows your business down.</b><small>You approve the price before work starts.</small>`);
    return { W, H: y + 340, heroH, parts, btn };
  }

  let box, stage, world, page, L, t = 0, playing = false, last = 0, frame = 0, shown = [], tiles = [], narrow;
  const el = (cls, html = "", parent = world) => {
    const e = document.createElement("div");
    e.className = cls;
    e.innerHTML = html;
    parent.append(e);
    return e;
  };

  function build() {
    narrow = innerWidth / innerHeight < .9;
    L = layout(narrow);
    world.innerHTML = "";
    page = el("fo-page");
    page.style.width = L.W + "px";
    shown = L.parts.map(p => {
      const shade = p.lift ? el("fo-shade") : null, node = el("fo-piece " + p.cls, p.html);
      for (const n of [shade, node]) if (n) { n.style.width = p.w + "px"; n.style.height = p.h + "px"; }
      return { ...p, node, shade };
    });
    // four small logo tiles that leave the hero button, and one that drifts past later
    tiles = [0, 1, 2, 3, 4].map(() => el("fo-tile", '<img src="/assets/logo.svg" alt="">'));
  }

  function draw() {
    const w = stage.clientWidth, h = stage.clientHeight, { W, H, heroH } = L;
    const near = Math.min(w / (W * (narrow ? .96 : 1.12)), h / 560);
    const startY = narrow ? 420 : heroH * .46, footY = H - 260;
    const rise = step(t, 7.75, 9.25), dive = step(t, 9.47, 9.97), flat = step(t, 8.15, 8.95);
    const tilt = 56 * (1 - flat);
    const glideY = mix(startY, footY, share(t));
    const glideK = near * 1360 / mix(1360, 1700, ease(t / 7.3));
    const overK = Math.min(h * .9 / H, w * .92 / W) * (1 + .035 * step(t, 9.25, 9.47));
    const endK = Math.min(w * (narrow ? .92 : .7) / W, 1.2);
    let k = Math.exp(mix(Math.log(glideK), Math.log(overK), rise));
    let yc = mix(glideY, H / 2, rise);
    if (t > 9.47) {
      const top = mix(h / 2 - H / 2 * overK, h * (narrow ? .42 : .44), dive);
      k = Math.exp(mix(Math.log(overK), Math.log(endK), dive)) * (1 + .02 * step(t, 10.6, END));
      yc = (h / 2 - top) / k;
    }
    stage.style.perspective = 1500 * near + "px";
    world.style.transform = `rotateX(${tilt}deg) scale3d(${k},${k},${k}) translate3d(${-W / 2}px,${-yc}px,0)`;
    page.style.height = mix(H, heroH, dive) + "px";
    page.style.borderRadius = mix(24, 38, dive) + "px";

    const lean = Math.sin(tilt * Math.PI / 180);
    const blur = cy => {
      const d = cy - yc;
      return Math.round(lean * (d > 240 ? Math.min(12, (d - 240) / 55) : d < -520 ? Math.min(3, (-d - 520) / 260) : 0) * 2) / 2;
    };
    for (const p of shown) {
      const cy = p.y + p.h / 2, f = ease(1.7 * (1 - Math.abs(cy - yc + 40) / 560)) * (1 - rise);
      // the hero stands up as the film starts, later pieces as the camera reaches them
      const up = cy < heroH ? f * step(t, .1, 1.35) : f;
      const z = p.lift * up, b = blur(cy), fade = cy > heroH ? 1 - dive : 1;
      p.node.style.transform = `translate3d(${p.x}px,${p.y}px,${z + 1}px) rotateX(${-p.stand * up}deg)`;
      p.node.style.filter = b ? `blur(${b}px)` : "";
      p.node.style.opacity = fade;
      p.node.style.visibility = fade < .02 || (lean > .2 && cy - yc > 1500) ? "hidden" : "";
      if (p.shade) {
        p.shade.style.transform = `translate3d(${p.x + .1 * z}px,${p.y + 4 + .36 * z}px,.5px)`;
        p.shade.style.filter = `blur(${7 + .3 * z}px)`;
        p.shade.style.opacity = z > 2 ? .2 * fade : 0;
      }
    }

    const grow = step(t, .1, 1.35), trail = step(t, 1.2, 2.4);
    const corner = [[-70, 30], [W - 40, -10], [-90, 330], [W - 10, 360]];
    tiles.forEach((tile, i) => {
      let x, y, z, size, o = 1;
      if (i < 4) {
        x = mix(L.btn.x + 236 + i * 40, corner[i][0], grow);
        y = mix(L.btn.y + 14, corner[i][1], grow) + trail * (300 + i * 30);
        z = mix(8, 120, grow);
        size = mix(32, narrow ? 90 : 130 + i % 2 * 30, grow);
        o = 1 - step(t, 2.6, 3.4);
      } else {
        x = -80;
        y = mix(startY, footY, share(5.4)) + 160;
        z = 190;
        size = 150;
        o = step(t, 4.2, 4.8) * (1 - step(t, 6.2, 6.8));
      }
      const b = blur(y);
      tile.style.width = tile.style.height = size + "px";
      tile.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateX(-30deg)`;
      tile.style.filter = b ? `blur(${b}px)` : "";
      tile.style.opacity = o * (1 - rise);
    });

    // the closing line, word by word
    const card = box.querySelector(".fo-end");
    card.style.visibility = t < 9.97 ? "hidden" : "visible";
    card.querySelector(".fo-badge").style.opacity = step(t, 10.02, 10.3);
    card.querySelectorAll(".fo-line").forEach((line, n) => line.querySelectorAll("span").forEach((word, i) => {
      const f = step(t, (n ? 10.36 : 10.12) + i * (n ? .05 : .06), (n ? 10.7 : 10.46) + i * (n ? .05 : .06));
      word.style.opacity = f;
      word.style.transform = `translateY(${16 * (1 - f)}px)`;
      word.style.filter = f < 1 ? `blur(${12 * (1 - f)}px)` : "";
    }));
    const end = card.querySelector(".fo-actions"), o = step(t, 10.9, 11.4);
    end.style.opacity = o;
    end.style.visibility = o ? "visible" : "hidden";
    box.querySelector(".fo-bar i").style.width = t / END * 100 + "%";
  }

  const setPlay = on => {
    playing = on;
    const b = box.querySelector(".fo-play");
    b.textContent = on ? "Pause" : t >= END ? "Replay" : "Play";
  };
  const seek = v => { t = Math.min(END, Math.max(0, v)); draw(); };
  function tick(now) {
    if (!box.open) return;
    if (playing) {
      seek(t + Math.min(.05, (now - last) / 1000));
      if (t >= END) setPlay(false);
    }
    last = now;
    frame = requestAnimationFrame(tick);
  }

  function create() {
    document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;700&family=Instrument+Serif:ital@1&display=swap">');
    box = document.createElement("dialog");
    box.className = "ez-story";
    box.setAttribute("aria-label", "What EzyDhandha does");
    const words = s => s.split(" ").map(x => `<span>${x}</span>`).join(" ");
    box.innerHTML = `<div class="fo-stage"><div class="fo-world"></div></div>
      <div class="fo-end">
        <p class="fo-badge"><img src="/assets/logo.svg" alt="">EzyDhandha</p>
        <h2 class="fo-line">${words(lines[0])}</h2><p class="fo-line fo-tail">${words(lines[1])}</p>
        <div class="fo-actions"><a href="/bots/">See all bots</a><button type="button" class="fo-ask">Ask Ezu</button></div>
      </div>
      <button type="button" class="ez-close" aria-label="Close">${D.icon("close")}</button>
      <button type="button" class="fo-play">Pause</button>
      <div class="fo-bar" aria-hidden="true"><i></i></div>`;
    document.body.append(box);
    stage = box.querySelector(".fo-stage");
    world = box.querySelector(".fo-world");
    box.querySelector(".ez-close").onclick = () => box.close();
    box.querySelector(".fo-play").onclick = () => {
      if (!playing && t >= END) seek(0);
      setPlay(!playing);
    };
    // Ezu's own button closes the chat on outside clicks, so open it after this click ends
    box.querySelector(".fo-ask").onclick = () => { box.close(); setTimeout(() => $("#ask").click()); };
    box.addEventListener("close", () => { cancelAnimationFrame(frame); document.documentElement.classList.remove("ez-lock"); });
    // scrolling, dragging or arrow keys take over the camera
    const move = d => { setPlay(false); seek(t + d); setPlay(false); };
    box.addEventListener("wheel", e => { e.preventDefault(); move(e.deltaY / 500); }, { passive: false });
    let touch = null;
    box.addEventListener("touchstart", e => { touch = e.touches[0].clientY; }, { passive: true });
    box.addEventListener("touchmove", e => {
      e.preventDefault();
      const y = e.touches[0].clientY;
      move((touch - y) / 150);
      touch = y;
    }, { passive: false });
    box.addEventListener("keydown", e => {
      const d = { ArrowDown: .4, PageDown: 1.2, ArrowUp: -.4, PageUp: -1.2 }[e.key];
      if (d) { e.preventDefault(); move(d); }
    });
    addEventListener("resize", () => { if (box.open) { build(); draw(); } });
  }

  function open() {
    if (!box) create();
    document.documentElement.classList.add("ez-lock");
    box.showModal();
    build();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    t = calm ? END : 0;
    draw();
    setPlay(!calm);
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  D.flyover = { open, seek: v => { setPlay(false); seek(v); } };
  document.addEventListener("click", e => { if (e.target.closest("[data-story]")) open(); });
})();
