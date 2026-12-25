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
  const current = choices.find(p => p.id === requested) || choices[0] || (home ? D.byId("whatsapp-sales") : null);
  let watching = !home;
  D.current = () => watching ? current : null;

  const logo = `<a class="brand" href="/" aria-label="EzyDhandha home">
    <img class="logo white-logo" alt="" width="554" height="92" src="/assets/logo-full-white.svg">
    <img class="logo black-logo" alt="" width="554" height="92" src="/assets/logo-full-black.svg"></a>`;
  const nav = [...Object.values(shops), {path:"bots",title:"All bots"}, {path:"how-it-works",title:"How it works"}];
  const header = `<svg class="defs-only" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="g-area" x2="0" y2="1"><stop offset="0" stop-color="#E51806" stop-opacity=".32"/><stop offset="1" stop-color="#E51806" stop-opacity="0"/></linearGradient>
    </defs></svg><a class="skip" href="#main">Skip to content</a>
    <header class="head">${logo}
      <nav id="nav" aria-label="Main">${nav.map(s => `<a href="/${s.path}/"${s.path === page ? ' aria-current="page"' : ""}>${s.title}</a>`).join("")}</nav>
      <div class="head-end">
        <button class="icon-btn" id="theme" aria-label="Switch colour theme"></button>
        <button class="icon-btn" id="cart-btn" aria-label="Your order">${icon("cart")}<b class="count" id="cart-count" hidden></b></button>
        <button class="icon-btn" id="menu" aria-label="Menu" aria-controls="nav" aria-expanded="false">${icon("menu")}</button>
      </div>
    </header>`;

  const example = {
    ecommerce: "outfit-builder", restaurant: "order-taking", clinic: "waiting-list",
    realestate: "flat-shortlist", salons: "membership-renewal", coaching: "trial-class"
  };
  function businessLink(id, shop) {
    const p = D.byId(example[id]);
    return `<a href="/${shop.path}/" data-ind="${id}">
      <div class="object-cover cover-${p.scene}" aria-hidden="true">${D.cardArt[p.scene](p.demo)}</div>
      <span>${shop.title.replace(" and ", " & ")}${icon("arrow")}</span>
    </a>`;
  }

  function welcome() {
    return `<section class="hero glass">
      <div class="wrap"><h1>Business AI, <em>ready to order</em></h1><p>Pick what slows you down. See the bot that fixes it.</p></div>
    </section>
    <section class="choose wrap" aria-labelledby="chooser">
      <h2 id="chooser">Choose your business</h2>
      <div id="demo-industries">${Object.entries(shops).map(([id,s]) => businessLink(id,s)).join("")}</div>
    </section>`;
  }

  function demo(p) {
    const shop = shops[p.industry];
    const heading = home ? '<h2>Watch it <em>work</em></h2>' :
      `<div><h1>${shop.title}</h1><span>${D.industries.find(i => i.id === industry).open ? "Open now" : "Opening next"}</span></div>`;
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
  const content = (home ? welcome() : "") + (current ? demo(current) : "") +
    D.pageContent(page, shops, products, choices);
  $("#store").innerHTML = `${header}<main id="main" tabindex="-1">${content}${page === "order" ? order : ""}</main>
    ${footer}${dock}${page !== "order" ? order : ""}`;
  D.startPage(shops);
  const oldLinks = { "#products": "/bots/", "#shops": "/#demo-industries", "#how": "/how-it-works/", "#faq": "/how-it-works/#faq", "#compare": "/how-it-works/#compare" };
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
      loader.innerHTML = "<i></i>".repeat(5);
      document.body.append(loader);
      setTimeout(() => loader.remove(), 800);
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
