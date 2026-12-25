/* The home page, laid out like a large online store: search and categories, a banner,
   the businesses, rows of bots, four tiles and a wide footer. main.js calls D.home.*. */
(() => {
  const D = window.EZD;
  const img = (src, alt = "", cls = "") => `<img class="${cls}" src="/assets/img/${src}" alt="${alt}" loading="lazy">`;

  const slides = [
    { title: "Run your shop", gold: "Watch. Choose. Order.", text: "AI agents that answer buyers, confirm orders and follow up.", to: "/online-shops/",
      art: `<div class="hs-art hs-shop">${["hoodie-cut.webp", "sweats-cut.webp", "sneaker-cut.webp"].map(f => `<img src="/assets/img/${f}" alt="">`).join("")}</div>` },
    { title: "Serve your guests", gold: "Orders. Tables. Reviews.", text: "Take orders on WhatsApp and send the kitchen a clear ticket.", to: "/restaurants/",
      art: `<div class="hs-art hs-photo"><img src="/assets/img/paneer-tikka.jpg" alt=""></div>` },
    { title: "Sell more homes", gold: "Sort. Match. Visit.", text: "Find serious buyers and book their site visits.", to: "/real-estate/",
      art: `<div class="hs-art hs-flats">${["flat-a.jpg", "flat-b.jpg", "flat-c.jpg"].map(f => `<img src="/assets/img/${f}" alt="">`).join("")}</div>` }
  ];

  const pictures = {
    ecommerce: "hoodie-shop.webp", restaurant: "paneer-tikka.jpg", clinic: "cards/appointments.jpg",
    realestate: "flat-a.jpg", salons: "cards/chair-booking.jpg", coaching: "cards/trial-class.jpg"
  };

  const perks = [
    ["play", "Watch first", "A demo for every bot"], ["box", "Set up for you", "We connect your tools"],
    ["users", "Team training", "Before we hand over"], ["cash", "Pay in two parts", "Half to start, half on delivery"],
    ["chat", "Ask Ezu", "Questions about the store"]
  ];
  const promises = [
    ["check", "Your rules", "Prices and limits you set"], ["users", "A person when needed", "Odd cases come to your team"],
    ["tag", "Price agreed first", "Work starts after your yes"], ["search", "Tested", "Checked before you use it"],
    ["repeat", "Add more later", "Pick another bot any time"]
  ];

  const strip = (list, cls) => `<ul class="${cls}">${list.map(([i, t, s]) =>
    `<li>${D.icon(i)}<span><b>${t}</b><small>${s}</small></span></li>`).join("")}</ul>`;

  const product = p => `<li class="hs-card">
    <a href="${D.link(p)}" aria-label="Watch the ${p.name} demo"><img src="/assets/img/cards/${p.id}.jpg" alt="" width="400" height="400" loading="lazy"><span class="hs-tag">${D.icon("play")}Demo</span></a>
    <h3>${p.name}</h3><p>${p.line}</p><strong>Price agreed first</strong>
    <button type="button" class="hs-add" data-add="${p.id}">Add</button></li>`;

  const row = (id, title, ids, to, more) => `<section class="wrap hs-block" aria-labelledby="${id}-h">
    <div class="hs-head"><h2 id="${id}-h">${title}</h2><a href="${to}">${more}</a></div>
    <div class="hs-scroller">
      <ul class="hs-row" id="${id}">${ids.map(D.byId).map(product).join("")}</ul>
      <button type="button" class="hs-arrow hs-next" data-scroll="${id}" aria-label="Show more bots">${D.icon("arrow")}</button>
    </div></section>`;

  function page(shops) {
    const count = key => D.products.filter(p => p.industry === key).length;
    const list = Object.entries(shops);
    const tiles = [
      ["For online shops", "Sales, returns and product photos", "/online-shops/", "See shop bots", "hoodie-cut.webp", "a"],
      ["For restaurants", "Orders, tables and party quotes", "/restaurants/", "See food bots", "paneer-tikka.jpg", "b"],
      ["For clinics", "Appointments and patient questions", "/clinics/", "See clinic bots", "cards/appointments.jpg", "c"]
    ];
    return `
    <nav class="hs-sub" aria-label="Store">
      <button type="button" id="hs-cats" aria-expanded="false" aria-controls="hs-side">${D.icon("menu")}All categories</button>
      <div><a href="/bots/">All bots</a>${list.map(([, s]) => `<a href="/${s.path}/">${s.title}</a>`).join("")}<a href="/how-it-works/">How it works</a></div>
    </nav>
    <section class="hs-hero" aria-label="Featured">
      <div class="wrap hs-hero-in">
        <div class="hs-side" id="hs-side"><h2>Shop by business</h2>
          <ul>${list.map(([id, s]) => `<li><a href="/${s.path}/">${D.icon(s.icon)}<span>${s.title}</span><small>${count(id)}</small></a></li>`).join("")}
            <li><a href="/bots/">${D.icon("list")}<span>See all bots</span><small>${D.products.length}</small></a></li></ul>
        </div>
        <div class="hs-slides" id="hs-slides">${slides.map((s, i) => `<div class="hs-slide" ${i ? "hidden" : ""}>
            <div class="hs-copy">${i ? "<h2>" : "<h1>"}${s.title}<span>${s.gold}</span>${i ? "</h2>" : "</h1>"}<p>${s.text}</p>
              <div class="hs-actions"><a class="hs-btn" href="${s.to}">Watch demos</a><a class="hs-btn hs-line" href="/bots/">All ${D.products.length} bots</a></div></div>
            ${s.art}</div>`).join("")}
          <div class="hs-dots">${slides.map((s, i) => `<button type="button" data-slide="${i}" aria-label="Banner ${i + 1}: ${s.title}" aria-pressed="${!i}"></button>`).join("")}</div>
        </div>
      </div>
      <button type="button" class="hs-arrow hs-prev" data-step="-1" aria-label="Previous banner">${D.icon("arrow")}</button>
      <button type="button" class="hs-arrow hs-next" data-step="1" aria-label="Next banner">${D.icon("arrow")}</button>
    </section>
    <div class="wrap">${strip(perks, "hs-perks")}</div>
    <section class="wrap hs-block" id="shops" aria-labelledby="shops-h">
      <div class="hs-head"><h2 id="shops-h">Shop by business</h2><a href="/bots/">View all</a></div>
      <ul class="hs-circles">${list.map(([id, s]) => `<li><a href="/${s.path}/"><span>${img(pictures[id])}</span><b>${s.title}</b><small>${count(id)} bots</small></a></li>`).join("")}</ul>
    </section>
    ${row("hs-start", "Good bots to start with", ["whatsapp-sales", "cod-check", "order-taking", "missed-call", "flat-shortlist", "chair-booking"], "/bots/", "View all bots")}
    <section class="wrap hs-tiles" aria-label="Offers by business">
      ${tiles.map(([t, s, to, cta, pic, c]) => `<a class="hs-tile hs-${c}" href="${to}"><h3>${t}</h3><p>${s}</p><span class="hs-btn">${cta}</span>${img(pic)}</a>`).join("")}
      <div class="hs-tile hs-d"><h3>Not sure?</h3><p>Tell Ezu what slows you down.</p><button type="button" class="hs-btn" id="hs-ask">Ask Ezu</button></div>
    </section>
    <div class="wrap">${strip(promises, "hs-trust")}</div>
    ${row("hs-shop", "For online shops", ["product-photo", "returns", "cart-recovery", "size-finder", "drop-alerts", "marketplace-listing"], "/online-shops/", "View all")}
    <section class="wrap hs-band">
      <div><h2>${D.products.length} bots</h2><p>For ${list.length} kinds of business</p></div>
      <div><h2>How ordering works</h2><p>Choose, request a call, get set up</p><a href="/how-it-works/">See the steps</a></div>
      <div><h2>Your order</h2><p>Send your list on WhatsApp</p><button type="button" class="hs-btn" data-order>Review order</button></div>
    </section>`;
  }

  function footer(logo, shops) {
    const links = items => `<ul>${items.map(([t, to]) => `<li><a href="${to}">${t}</a></li>`).join("")}</ul>`;
    return `<footer class="hs-foot night"><div class="wrap">
      <div>${logo}<p>AI agents and automations for everyday business work.</p></div>
      <div><h3>Businesses</h3>${links(Object.values(shops).map(s => [s.title, `/${s.path}/`]))}</div>
      <div><h3>Popular bots</h3>${links(["whatsapp-sales", "order-taking", "appointments", "product-photo"].map(D.byId).map(p => [p.name, D.link(p)]))}</div>
      <div><h3>Help</h3>${links([["How it works", "/how-it-works/"], ["How you pay", "/how-it-works/#payment"], ["Questions", "/how-it-works/#faq"], ["Store or agency?", "/how-it-works/#compare"]])}</div>
      <div><h3>Your order</h3>${links([["Review your order", "/order/"], ["All bots", "/bots/"]])}</div>
    </div><p class="wrap hs-legal">© 2026 EzyDhandha. Built and delivered by Zariva AI.</p></footer>`;
  }

  function start() {
    const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
    // the search box sits in the top bar and opens the bot list with the words typed
    $(".head .brand").insertAdjacentHTML("afterend", `<form class="hs-search" action="/bots/" role="search">
      <input type="search" name="q" placeholder="Search bots, tasks or businesses" aria-label="Search bots" maxlength="100">
      <button type="submit" aria-label="Search">${D.icon("search")}</button></form>`);

    let at = 0;
    const panes = $$(".hs-slide");
    const show = i => {
      at = (i + panes.length) % panes.length;
      panes.forEach((p, k) => p.hidden = k !== at);
      $$("[data-slide]").forEach((d, k) => d.setAttribute("aria-pressed", k === at));
    };
    $$("[data-slide]").forEach(b => b.onclick = () => show(+b.dataset.slide));
    $$("[data-step]").forEach(b => b.onclick = () => show(at + +b.dataset.step));
    $$("[data-scroll]").forEach(b => b.onclick = () => {
      const list = document.getElementById(b.dataset.scroll);
      const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 4;
      list.scrollTo({ left: end ? 0 : list.scrollLeft + list.clientWidth * .8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    const cats = $("#hs-cats"), side = $("#hs-side");
    cats.onclick = () => {
      // on small screens the list opens; on wide screens it is already there, so move to it
      if (getComputedStyle(cats).getPropertyValue("--fixed").trim()) return side.querySelector("a").focus();
      const open = side.classList.toggle("open");
      cats.setAttribute("aria-expanded", open);
    };
    // Ezu's own button lives in the order bar; stop this click from closing the chat again
    $("#hs-ask").onclick = e => { e.stopPropagation(); $("#ask").click(); };
  }

  D.home = { page, footer, start };
})();
