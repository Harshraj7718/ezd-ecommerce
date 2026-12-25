(() => {
  const D = window.EZD, { icon } = D;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const { page, industry } = document.body.dataset;
  const home = page === "home", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shops = {
    ecommerce: { path: "online-shops", title: "Online shops", label: "Online shop", icon: "cart", color: "red" },
    restaurant: { path: "restaurants", title: "Restaurants", label: "Restaurant", icon: "bowl", color: "flame" },
    clinic: { path: "clinics", title: "Clinics", label: "Clinic", icon: "medical", color: "silver" },
    realestate: { path: "real-estate", title: "Real estate", label: "Real estate", icon: "home", color: "amber" },
    salons: { path: "salons-and-gyms", title: "Salons and gyms", label: "Salon or gym", icon: "scissors", color: "red" },
    coaching: { path: "coaching-and-tuition", title: "Coaching and tuition", label: "Coaching or tuition", icon: "book", color: "red" }
  };
  D.icons.medical = '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>';
  D.icons.menu = '<path d="M3 6h18M3 12h18M3 18h18"/>';
  D.icons.down = '<path d="M5 9l7 7 7-7"/>';
  D.icons.arrow = '<path d="M4 12h16m-7-7 7 7-7 7"/>';
  D.logoMark = '<img src="/assets/logo.svg" alt="" width="30" height="30">';
  D.byId = id => D.products.find(p => p.id === id);
  D.paint = p => {
    const [c, d, o, l] = D.colors[p.color];
    return `--c:${c};--d:${d};--o:${o};--p:${l}`;
  };
  D.link = p => `/${shops[p.industry].path}/?bot=${p.id}`;
  const products = key => D.products.filter(p => p.industry === key);
  const choices = products(industry);
  const requested = new URLSearchParams(location.search).get("bot");
  const current = choices.find(p => p.id === requested) || choices[0] || null;
  let watching = !home;
  D.current = () => watching ? current : null;

  const logo = `<a class="brand" href="/" aria-label="EzyDhandha home">
    <img class="logo white-logo" alt="" width="554" height="92" src="/assets/logo-full-white.svg">
    <img class="logo black-logo" alt="" width="554" height="92" src="/assets/logo-full-black.svg"></a>`;
  const nav = [...Object.values(shops), {path:"bots",title:"All bots"}, {path:"how-it-works",title:"How it works"}];
  const header = `<svg class="defs-only" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="g-area" x2="0" y2="1"><stop offset="0" stop-color="#171717" stop-opacity=".32"/><stop offset="1" stop-color="#171717" stop-opacity="0"/></linearGradient>
    </defs></svg><a class="skip" href="#main">Skip to content</a>
    <header class="head">${logo}
      <nav id="nav" aria-label="Main">${nav.map(s => `<a href="/${s.path}/"${s.path === page ? ' aria-current="page"' : ""}>${s.title}</a>`).join("")}</nav>
      <div class="head-end">
        <button class="icon-btn" id="theme" aria-label="Switch colour theme"></button>
        <button class="icon-btn" id="cart-btn" aria-label="Your order">${icon("cart")}<b class="count" id="cart-count" hidden></b></button>
        <button class="icon-btn" id="menu" aria-label="Menu" aria-controls="nav" aria-expanded="false">${icon("menu")}</button>
      </div>
    </header>`;

  function demo(p) {
    const shop = shops[p.industry];
    const heading = home ? '<h2>Watch one bot work</h2>' :
      `<h1>${shop.title}</h1>`;
    return `<section id="demo" class="demo wrap" aria-labelledby="demo-name">
      <div class="demo-title">${heading}
        <div class="seg" role="group" aria-label="View">
          <button data-view="demo" aria-pressed="true">Demo</button>
          <button data-view="words" aria-pressed="false">In simple words</button>
        </div>
      </div>
      <div class="console-grid">
        <div class="demo-picker">
          ${home ? `<h3 id="demo-name">${p.name}</h3><p>${p.line}</p><a class="btn ghost" href="${D.link(p)}">More online shop demos ${icon("arrow")}</a>` :
          `<button id="pick-toggle" aria-expanded="false" aria-controls="picks" style="${D.paint(p)}">${icon(p.icon)}<span id="demo-name">${p.name}</span>${icon("down")}</button>
          <h2>What slows you down?</h2>
          <div id="picks">${choices.map(q => `<a href="${D.link(q)}" data-pick="${q.id}" tabindex="0" style="${D.paint(q)}"${p === q ? ' aria-current="page"' : ""}>
            ${icon(q.icon)}<span>${q.problem}<small>${q.name}</small></span></a>`).join("")}</div>`}
        </div>
        <div class="shop-window panel" id="window" style="${D.paint(p)}">
          <div id="view-demo">
            <div class="stage-box">
              <div class="stage" id="stage" role="img" aria-label="Demo of ${p.name}. ${p.beats.join(". ")}."></div>
              <div class="controls">
                <button class="icon-btn" id="play" aria-label="Play demo"></button>
                <input type="range" id="scrub" tabindex="0" min="0" max="1000" value="0" aria-label="Move through the demo">
                <span class="time" id="time"></span><span class="sample">Sample data</span>
                <button class="icon-btn" id="again" aria-label="Replay demo">${icon("replay")}</button>
              </div>
            </div>
            <ol class="beats" id="beats">${p.beats.map((b,i) => `<li><button data-beat="${i}"><i></i>${b}</button></li>`).join("")}</ol>
          </div>
          <div id="view-words" class="words" hidden><p class="big">${p.line}</p>
            <div class="ba"><div class="b"><h4>Before</h4><p>${p.before}</p></div><div class="a"><h4>After</h4><p>${p.after}</p></div></div>
            <dl><div><dt>You give us</dt><dd>${p.need}</dd></div><div><dt>You get</dt><dd>${p.get}</dd></div></dl>
          </div>
        </div>
      </div>
    </section>`;
  }

  const dock = `<div class="dock" id="dock">
    <button class="btn ask-us" id="ask" aria-expanded="false" aria-controls="chat">Ask Ezu</button>
    ${page === "order" ? '<a href="/bots/" class="btn ghost" id="add">Browse bots</a>' :
      '<button class="btn primary order-now" id="add">Order now</button>'}
    </div><div class="toast" id="toast" role="status"></div>`;
  const footer = `<footer class="store-foot"><div class="wrap">${logo}
    <nav aria-label="Footer"><a href="/bots/">All bots</a><a href="/how-it-works/">How it works</a><a href="/order/">Your order</a></nav>
    <p>© 2026 EzyDhandha. Built and delivered by Zariva AI.</p></div></footer>`;
  const order = '<div id="order-root"></div>';
  const content = (home ? D.home.page(shops) : "") + (current ? demo(current) : "") +
    D.pageContent(page, shops, products, choices);
  $("#store").innerHTML = `${header}<main id="main" tabindex="-1">${content}${page === "order" ? order : ""}</main>
    ${home ? D.home.footer(logo, shops) : footer}${dock}${page !== "order" ? order : ""}`;
  D.startPage(shops);
  if (home) D.home.start();
  const oldLinks = { "#products": "/bots/", "#how": "/how-it-works/", "#faq": "/how-it-works/#faq", "#compare": "/how-it-works/#compare" };
  if (home) {
    const redirect = () => { if (oldLinks[location.hash]) location.replace(oldLinks[location.hash]); };
    window.addEventListener("hashchange", redirect);
    redirect();
  }

  try {
    if (!calm && !sessionStorage.getItem("ezd-visited")) {
      sessionStorage.setItem("ezd-visited", "1");
      const loader = document.createElement("div");
      loader.className = "loader";
      loader.setAttribute("aria-hidden","true");
      // The logo in three pieces, so each can move on its own (same shapes as assets/logo-full-white.svg)
      loader.innerHTML = `<svg viewBox="8 15 554 92" fill="#fff" fill-rule="evenodd">
        <g class="ld-cart"><path fill="#E03301" d="M461.8 16.8H474C480 16.8 482.6 19.6 483.6 25.5L485.4 34.6C486 37.6 487.6 38.6 490.5 38.6H553C559.2 38.6 562 43.2 559.5 48.5L546.8 75C544.7 79.3 541.7 81 536.7 81H496.5C490.7 81 487.6 78.3 486.5 72.8L478.7 30C478.2 26.9 477 25.7 473.8 25.7H461.8A4.45 4.45 0 0 1 461.8 16.8ZM487.7 93.7a7.8 7.8 0 1 0 15.6 0a7.8 7.8 0 1 0-15.6 0ZM519.6 93.7a7.8 7.8 0 1 0 15.6 0a7.8 7.8 0 1 0-15.6 0Z"/><path fill="none" stroke="#fff" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" d="M510 52.6 500 59.5 510 66.4M531 52.6 541.3 59.5 531 66.4M526.3 48.6 514.7 70.8"/></g>
        <path class="ld-ezy" d="M9.4 31.3H47.8V41.7H21.5V53.8H45.2V63.9H21.5V77.8H48V88.4H9.4ZM89.2 46.8C89.2 49.5 90 53.6 89.1 56.2C88.3 58.8 71.7 75 68.6 78.5L89.6 78.5L89.6 88.3L54.1 88.3C54 85.6 53.3 81.6 54.1 79C55.1 75.6 69.6 62.2 72.9 57.8C72.3 57.6 71.9 57.1 71.4 56.8C70.2 56.1 57 56.7 54.7 56.7L54.7 46.8L89.2 46.8ZM92.3 46.7L104.5 46.7L114.2 73.6C114.5 73.1 115.1 72.8 115.5 72.3C116.7 70.9 122.5 50.6 124.2 46.7L136.1 46.7C131 59.4 126.5 72.3 121.6 85C120 89 119 93.4 116.9 97.2C116 98.9 114.8 100.6 113.2 101.8C108.5 105.7 103.1 105.3 97.4 105.2L97.4 95.7C102 95.6 107.6 95 108.2 89.1C108.5 86.3 94.4 52.5 92.3 46.7Z"/>
        <path class="ld-dhandha" d="M140.5 29.5C151.6 29.3 166.2 27.5 176.1 32.9C196.4 44 194 78.7 171.9 86.2C163.3 89.1 149.7 87.7 140.5 87.6L140.5 29.5ZM152.5 40.4L152.5 76.6C158.2 76.6 164.6 77.5 169.9 74.6C180.7 68.6 180.4 49.1 170.1 42.7C164.9 39.5 158.3 40.4 152.5 40.4ZM196 28.9L207.6 28.9L207.6 50.2C212.6 46.1 217.8 43.4 224.5 45.3C236 48.6 235.3 60.9 235.3 70.5C235.3 76.1 235.3 81.8 235.2 87.4L223.7 87.4C223.7 81.7 223.7 76.1 223.7 70.4C223.7 67.4 224.2 63.8 223.5 60.9C222.7 57.9 220.3 55.6 217.3 55.2C206.3 53.4 207.6 66.1 207.6 73C207.6 77.8 207.6 82.6 207.5 87.4L196 87.4L196 28.9ZM279.9 87L269.4 87L268 82.6C247.1 99.6 230.2 71.8 248.8 63.8C255 61.1 262.4 61.7 269 61.7C268.5 59.9 268.1 57.6 266.9 56C264.6 52.9 259.1 52.3 256 54.5C254.7 55.4 253.5 56.9 252.6 58.1L241.9 58.1C244.2 51.6 247.4 46.5 254.6 45C259 44 264.1 44.1 268.5 45.4C272.4 46.5 276.2 49.1 278 52.9C281.3 59.6 278.9 78.4 279.9 87ZM267.9 69.1C266.6 67.8 249.4 68.7 252.8 76.3C255.9 83.4 268.2 78.7 268.4 71.5C268.4 70.8 268.5 69.7 267.9 69.1ZM326.9 86.9L315.5 86.9C315.5 81.3 316.6 63.1 314.4 58.8C312.6 55.2 308.3 53.8 304.6 55.2C302.1 56.1 300.4 57.8 299.5 60.4C297.8 65.6 298.9 80.6 298.8 86.9L287.5 86.9L287.5 45.4L297.6 45.4C297.8 45.8 298.4 45.9 298.7 46.3C299.1 46.8 299.3 49.2 299.4 49.9C303.9 45.8 308.5 43.5 314.8 44.7C328 47.2 326.9 60.5 326.9 70.8C326.9 76.2 326.9 81.6 326.9 86.9ZM363.9 28.4L375.5 28.4L375.5 86.7L365.5 86.7C365.3 86.3 364.7 86.2 364.4 85.8C363.9 85.3 363.8 83 363.6 82.3C358.8 86.3 354.2 88.8 347.8 87.4C328.8 83.4 327.3 51.1 345.7 45.3C353.3 42.8 358.1 45.1 363.9 50L363.9 28.4ZM364.2 66.1C364.4 51.5 345.7 50.5 344.5 65C343.3 80.3 364 82.3 364.2 66.1ZM383.9 28.3L395.4 28.3L395.4 49.9C400.3 45.9 405 43.3 411.6 44.6C424.4 47.1 423.3 60 423.3 70C423.3 75.5 423.3 81.1 423.4 86.6L411.7 86.6C411.7 80.7 412.7 64.5 411.2 59.7C409.8 55.3 404.8 53.3 400.6 55.1C398.2 56.2 396.2 58.4 395.6 61C394.9 63.6 395.3 66.8 395.3 69.5C395.3 75.2 395.3 80.9 395.3 86.6L383.9 86.6L383.9 28.3ZM468.2 86.5L458.2 86.5L456.2 82.3C434.4 99.8 418.1 69.2 438.1 62.9C444.2 61 451 61.7 457.2 61.5C456.8 59.9 456.6 57.6 455.6 56.1C453.4 52.5 447.1 52.1 443.9 54.5C442.6 55.4 441.4 56.7 440.5 57.8L430.3 57.8C432.7 50.6 435.4 46.5 443.1 44.8C446.8 44 450.9 44.1 454.6 44.6C468.6 46.9 468.2 58.3 468.1 69.5C468.1 75.2 468 80.9 468.2 86.5ZM456 68.7C454.1 67.3 437.2 68.9 440.9 76.1C444.3 82.6 456.8 78.3 456.6 71C456.6 70.3 456.7 69.2 456 68.7Z"/></svg>`;
      document.body.append(loader);
      setTimeout(() => loader.remove(), 3100);
    }
  } catch {}

  const setTheme = theme => {
    document.documentElement.dataset.theme = theme;
    $("#theme").innerHTML = icon(theme === "dark" ? "sun" : "moon");
    $("meta[name=theme-color]").content = theme === "dark" ? "#000000" : "#F0F0F1";
    try { localStorage.setItem("ezd-theme", theme); } catch {}
  };
  setTheme(document.documentElement.dataset.theme);
  window.addEventListener("pageshow", e => {
    if (e.persisted) {
      try { setTheme(localStorage.getItem("ezd-theme") || "dark"); } catch {}
    }
  });
  $("#theme").onclick = () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

  function disclosure(btn, area) {
    if (!btn) return;
    const set = open => {
      area.classList.toggle("expanded", open);
      btn.setAttribute("aria-expanded", open);
    };
    btn.onclick = event => {
      const opening = !area.classList.contains("expanded");
      set(opening);
      if (opening && (btn.id === "menu" || event.detail === 0)) {
        area.querySelector("a").focus({ preventScroll: true });
      }
    };
    document.addEventListener("click", e => { if (!btn.contains(e.target) && !area.contains(e.target)) set(false); });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && area.classList.contains("expanded")) { set(false); btn.focus(); }
    });
    document.addEventListener("focusin", e => { if (!btn.contains(e.target) && !area.contains(e.target)) set(false); });
  }
  disclosure($("#menu"), $("#nav"));
  disclosure($("#pick-toggle"), $("#picks"));
  D.show = id => { if (D.byId(id)) location.assign(D.link(D.byId(id))); };
  D.goTo = hash => {
    if (hash === "#order") D.openOrder();
    else if (hash === "#demo" && current) $("#demo").scrollIntoView();
    else location.assign(hash === "#compare" ? "/how-it-works/#compare" : "/bots/");
  };

  if (!current) return;
  const scrub = $("#scrub"), play = $("#play"), stage = $("#stage"), beats = $$("#beats li");
  const clock = ms => `0:${String(Math.round(ms / 1000)).padStart(2, "0")}`;
  const player = D.player = D.Player(stage, s => {
    const frac = s.t / s.end;
    scrub.value = frac * 1000;
    scrub.style.setProperty("--v", frac);
    scrub.setAttribute("aria-valuetext", clock(s.t));
    $("#time").textContent = `${clock(s.t)} / ${clock(s.end)}`;
    const label = s.playing ? "Pause demo" : s.t >= s.end ? "Play demo again" : "Play demo";
    if (play.getAttribute("aria-label") !== label || !play.firstChild) {
      play.setAttribute("aria-label", label);
      play.innerHTML = icon(s.playing ? "pause" : "play");
    }
    beats.forEach((li, i) => {
      li.classList.toggle("now", i === s.beat);
      li.classList.toggle("past", i < s.beat);
      const from = s.beats[i], to = s.beats[i + 1] || s.end;
      li.querySelector("i").style.setProperty("--p", Math.max(0, Math.min(1, (s.t - from) / (to - from))));
    });
  });
  player.load(current);
  let resume = !calm;
  if (calm) player.seek(player.end);
  // The fixed header and dock can hide the first sliver of a demo.
  // Wait for the picture to be readable before starting its clock.
  const rootMargin = "-64px 0px -66px 0px";
  const observer = new IntersectionObserver(([entry]) => {
    const visible = entry.intersectionRatio >= .35;
    if (visible && resume) { player.play(); resume = false; }
    if (!visible && player.playing) { resume = true; player.pause(); }
  }, { rootMargin, threshold: .35 });
  observer.observe(stage);
  if (home) $("#beats").hidden = true;
  if (home) new IntersectionObserver(([entry]) => {
    watching = entry.intersectionRatio >= .45;
    if (!$("#order-sheet")?.open) D.renderCart?.();
  }, { rootMargin, threshold: .45 }).observe($("#demo"));
  play.onclick = () => player.playing ? player.pause() : player.play();
  scrub.oninput = () => { const position = scrub.value / 1000; player.pause(); player.seek(player.end * position); };
  $("#again").onclick = () => { player.seek(0); player.play(); };
  $$("[data-beat]").forEach(b => b.onclick = () => { player.chapter(+b.dataset.beat); if (!calm) player.play(); });
  $$("[data-view]").forEach(b => b.onclick = () => {
    $$("[data-view]").forEach(t => t.setAttribute("aria-pressed", t === b));
    $("#view-demo").hidden = b.dataset.view !== "demo";
    $("#view-words").hidden = !$("#view-demo").hidden;
  });
})();
