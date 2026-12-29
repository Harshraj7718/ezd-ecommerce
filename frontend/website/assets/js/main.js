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
  D.icons.person = '<path d="M12 12a4.5 4.5 0 100-9 4.500 4.500 0 000 9zM3.500 21c1-4.500 4.500-6 8.500-6s7.500 1.500 8.500 6"/>';
  D.icons.menu = '<path d="M3 6h18M3 12h18M3 18h18"/>';
  D.icons.down = '<path d="M5 9l7 7 7-7"/>';
  D.icons.arrow = '<path d="M4 12h16m-7-7 7 7-7 7"/>';
  D.logoMark = '<img src="/assets/logo.svg" alt="" width="30" height="30">';
  D.byId = id => D.products.find(p => p.id === id);
  D.paint = p => {
    const [c, d, o, l] = D.colors[p.color];
    return `--c:${c};--d:${d};--o:${o};--p:${l}`;
  };
  D.text = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  D.link = p => p.own ? `/agent/?id=${p.id}` : `/${shops[p.industry].path}/?bot=${p.id}`;
  // Agents without a photo get a drawn sign
  D.pic = (p, size) => p.own ? `<span class="catalog-art own" aria-hidden="true">${icon(p.icon)}</span>` : `<img class="catalog-art" src="/assets/img/cards/${p.id}.jpg" width="${size}" height="${size}" alt="" loading="lazy">`;
  const products = key => D.products.filter(p => p.industry === key);
  const choices = products(industry);
  const requested = new URLSearchParams(location.search).get("bot");
  let current = choices.find(p => p.id === requested) || choices[0] || null;
  let watching = !home;
  D.current = () => watching ? current : null;

  const logo = `<a class="brand" href="/" aria-label="EzyDhandha home">
    <img class="logo white-logo" alt="" width="554" height="98" src="/assets/logo-full-white.svg">
    <img class="logo black-logo" alt="" width="554" height="98" src="/assets/logo-full-black.svg"></a>`;
  const nav = [...Object.values(shops), {path:"bots",title:"All bots"}, {path:"how-it-works",title:"How it works"}];
  const header = `<svg class="defs-only" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="g-area" x2="0" y2="1"><stop offset="0" stop-color="#101E55" stop-opacity=".32"/><stop offset="1" stop-color="#101E55" stop-opacity="0"/></linearGradient>
    </defs></svg><a class="skip" href="#main">Skip to content</a>
    <header class="head">${logo}
      <nav id="nav" aria-label="Main">${nav.map(s => `<a href="/${s.path}/"${s.path === page ? ' aria-current="page"' : ""}>${s.title}</a>`).join("")}</nav>
      <div class="head-end">
        <button type="button" class="auth up" data-auth aria-haspopup="dialog">Sign in / Sign up</button>
        <button type="button" class="icon-btn" id="account" data-auth aria-haspopup="dialog" aria-label="Sign in or sign up">${icon("users")}</button>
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
  // Agents an admin added in the shop. They come from the database, so there are none while the accounts app does not answer.
  // They have no demo to play: each one has its own page at /agent/.
  const kinds = { shop: "ecommerce", salon: "salons" };
  D.agents = fetch("/api/agents").then(r => r.ok ? r.json() : []).catch(() => []).then(list => {
    const own = list.map(a => { const industry = kinds[a.business] || a.business; return { ...a, own: true, industry, icon: shops[industry]?.icon || "box", color: "red", problem: a.before, aliases: [a.what, a.tools] }; });
    D.products.push(...own);
    if (page === "agent") current = own.find(p => p.id === new URLSearchParams(location.search).get("id")) || null;
    return own;
  });
  D.startPage(shops);

  // While the accounts app does not answer, the website says accounts are not open yet and orders go through WhatsApp.
  let signInPage = "", menuReady = false;
  D.account = fetch("/api/me").then(r => r.ok ? r.json() : null).then(me => {
    if (!me) return null;
    signInPage = "/sign-in";
    if (me.name) { signedIn(me); menuReady = true; }
    else $$("[data-auth]").forEach(b => b.removeAttribute("aria-haspopup"));
    return me;
  }).catch(() => null);
  // One visit a day from each browser, so the team knows how many people come. Only a total is kept. Agent sellers are not counted.
  D.account?.then(me => {
    if (!me || me.seller) return;
    try {
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), last = localStorage.getItem("ezd-visit");
      if (last === today) return;
      localStorage.setItem("ezd-visit", today);
      fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fresh: !last }) }).catch(() => {});
    } catch {}
  });
  // Signed in: the button shows the person's name and opens their account menu, the same one as on the account pages.
  function signedIn(me) {
    const text = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), button = $("#account");
    const waiting = me.menu.reduce((n, l) => n + (l.waiting || 0), 0);
    $(".head-end .auth").remove();
    // A builder account only sells, so the cart and the order buttons go away.
    document.documentElement.classList.toggle("seller", me.seller);
    button.classList.add("in");
    button.removeAttribute("aria-haspopup");
    button.setAttribute("aria-label", `Your account, ${me.name}`);
    button.setAttribute("aria-controls", "account-menu");
    button.setAttribute("aria-expanded", "false");
    button.innerHTML = `${icon("person")}<span>${text(me.name.split(" ")[0])}</span>${waiting ? `<b class="count">${waiting}</b>` : ""}`;
    const menu = document.createElement("div");
    menu.id = "account-menu";
    menu.innerHTML = `<p>Hello, ${text(me.name)}</p><nav aria-label="Account menu">${me.menu.map(l =>
      `<a href="${text(l.href)}">${text(l.name)}${l.waiting ? `<b aria-label="${l.waiting} waiting for you">${l.waiting}</b>` : ""}</a>`).join("")}</nav>
      <button type="button" class="auth to-theme">Switch colour theme</button>
      <form method="post" action="/api/sign-out"><button class="auth">Sign out</button></form>`;
    menu.querySelector(".to-theme").onclick = () => $("#theme").click();
    $(".head").append(menu);
    disclosure(button, menu);
    bell(me.news, text);
  }
  // Notifications, the same ones as on the account pages. Opening the bell marks them as read.
  function bell(news, text) {
    const button = document.createElement("button"), panel = document.createElement("div");
    button.type = "button";
    button.id = "news";
    button.className = "icon-btn";
    button.setAttribute("aria-controls", "news-list");
    button.setAttribute("aria-expanded", "false");
    panel.id = "news-list";
    const show = () => {
      button.setAttribute("aria-label", news.unread ? `Notifications, ${news.unread} new` : "Notifications");
      button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21.500h4"/></svg>${news.unread ? `<b class="count">${news.unread > 99 ? "99+" : news.unread}</b>` : ""}`;
    };
    const fill = () => {
      panel.innerHTML = `<p tabindex="-1">Notifications</p>${news.list.map(n => `<a href="${text(n.href)}"${n.fresh ? ' class="fresh"' : ""}><span>${text(n.body)}<small>${text(n.ago)}${n.fresh ? ", new" : ""}</small></span></a>`).join("") || "<div>Nothing yet. News about your account shows up here.</div>"}`;
    };
    show(); fill();
    $("#account").before(button);
    $(".head").append(panel);
    disclosure(button, panel);
    button.addEventListener("click", () => {
      if (!news.unread || !panel.classList.contains("expanded")) return;
      fetch("/api/news", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ upto: news.list[0].id }) })
        .then(r => { if (r.ok) { news.unread = 0; show(); } }).catch(() => {});
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && !panel.classList.contains("expanded")) fetch("/api/news").then(r => r.ok ? r.json() : null).then(n => { if (n) { news = n; show(); fill(); } }).catch(() => {});
    });
  }
  let account;
  const showAccount = () => {
    if (!account) {
      account = document.createElement("dialog");
      account.className = "account";
      account.setAttribute("aria-labelledby", "account-title");
      account.innerHTML = `<h2 id="account-title">Sign in / Sign up</h2>
        <p>Accounts are not open yet. You can watch every demo and send an order without one.</p>
        <div><a class="auth up" href="/order/">See your order</a><button type="button" class="auth">Close</button></div>`;
      account.querySelector("button").onclick = () => account.close();
      account.addEventListener("click", e => { if (e.target === account) account.close(); });
      document.body.append(account);
    }
    account.showModal();
  };
  document.addEventListener("click", e => {
    const button = e.target.closest("[data-auth]");
    if (button && !menuReady) signInPage ? location.assign(signInPage) : showAccount();
  });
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
      loader.innerHTML = `<svg viewBox="36 24 1522 270">
        <g class="ld-mark"><path fill="#E5FC99" fill-rule="evenodd" transform="translate(-2 -6.800) scale(.482)" d="M458 283C495 235 550 205 615 205C650 205 685 215 712 232V117A49 49 0 0 1 810 117V412A206 206 0 0 1 604 618C548 618 497 592 460 549C418 592 362 617 295 617A212 206 0 0 1 83 411A212 206 0 0 1 295 205C365 205 420 235 458 283ZM185 362C203 318 245 290 295 290C335 290 368 312 386 345L372 358Q366 362 358 362ZM180 443H395C420 443 440 430 460 407L510 350C540 312 570 292 612 292A115 117.500 0 0 1 727 409.500A115 117.500 0 0 1 612 527C560 527 520 500 498 458C492 444 478 440 465 452C430 485 385 532 305 532C245 532 195 495 180 443Z"/></g>
        <g class="ld-ezy"><path fill="#E5FC99" d="M584 124H663V139L618 196H664V217H581V202L627 145H584ZM667 124H695L721 183L745 124H771L714 254H687L707 206Z"/><path fill="none" stroke="#E5FC99" stroke-width="22" d="M486 170.500H564A39 36.500 0 1 0 555 194"/></g>
        <g class="ld-dhandha"><path fill="none" stroke="#E5FC99" stroke-width="23.500" d="M815.5 171a37.5 37.500 0 1 0 75 0a37.5 37.500 0 1 0-75 0M894 87V217M933.5 87V217M933.5 170C933.5 147 946.5 134.500 966.5 134.500C986.5 134.500 997.5 147 997.5 168V217M1032.5 171a37.5 37.500 0 1 0 75 0a37.5 37.500 0 1 0-75 0M1109 125V217M1149 125V217M1149 170C1149 147 1162 134.500 1182 134.500C1202 134.500 1214 147 1214 168V217M1249.5 171a37.5 37.500 0 1 0 75 0a37.5 37.500 0 1 0-75 0M1326 87V217M1366 87V217M1366 170C1366 147 1379 134.500 1399 134.500C1419 134.500 1430 147 1430 168V217M1464.5 171a37.5 37.500 0 1 0 75 0a37.5 37.500 0 1 0-75 0M1542 125V217"/></g></svg>`;
      document.body.append(loader);
      setTimeout(() => loader.remove(), 3100);
    }
  } catch {}

  const setTheme = theme => {
    document.documentElement.dataset.theme = theme;
    $("#theme").innerHTML = icon(theme === "dark" ? "sun" : "moon");
    $("meta[name=theme-color]").content = theme === "dark" ? "#080F34" : "#F4F8FD";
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
        area.querySelector("a, p").focus({ preventScroll: true });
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
