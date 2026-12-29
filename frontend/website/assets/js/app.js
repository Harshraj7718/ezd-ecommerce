/* The phone layout, made to feel like a shopping app: the home screen, and the
   categories and list screens on the bot page. Wider screens never show it (assets/css/app.css).
   Loads after order.js so the Add buttons work. */
(() => {
  const D = window.EZD, page = document.body.dataset.page;
  if (page !== "home" && page !== "bots") return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const kinds = [
    ["ecommerce", "Shops", "Online shops", "online-shops", "cart", "#E2F2FF", "#0B4A8F"],
    ["restaurant", "Food", "Restaurants", "restaurants", "bowl", "#FFE9DC", "#9A3F12"],
    ["clinic", "Clinics", "Clinics", "clinics", "medical", "#E3F6E8", "#17693A"],
    ["realestate", "Property", "Real estate", "real-estate", "home", "#FFF3CF", "#7A5600"],
    ["salons", "Salons", "Salons and gyms", "salons-and-gyms", "scissors", "#FBE4F1", "#8E1C63"],
    ["coaching", "Tuition", "Coaching and tuition", "coaching-and-tuition", "book", "#F3F3F3", "#626262"]
  ];
  const of = key => D.products.filter(p => p.industry === key);
  const pic = p => p.own ? D.pic(p) : `<img src="/assets/img/cards/${p.id}.jpg" alt="" width="400" height="400" loading="lazy">`;
  const addButton = p => `<button type="button" class="ha-add" data-add="${p.id}">Add</button>`;

  if (page === "home") {
    const small = p => `<li class="ha-item"><a href="${D.link(p)}">${pic(p)}<b>${p.name}</b></a>${addButton(p)}</li>`;
    const section = (title, to, more, body) => `<section class="ha-sec"><div class="ha-head"><h2>${title}</h2>${to ? `<a href="${to}">${more} ›</a>` : ""}</div>${body}</section>`;
    const banners = [
      ["Watch a bot sell", "Online shops", "/online-shops/", "cards/whatsapp-sales.jpg"],
      ["Orders to the kitchen", "Restaurants", "/restaurants/", "paneer-tikka.jpg"],
      ["Book every visit", "Clinics", "/clinics/", "cards/appointments.jpg"]
    ];
    const steps = [["play", "Watch a demo"], ["plus", "Add your bots"], ["chat", "Get a call"], ["cash", "Pay in two parts"]];
    $("#main").insertAdjacentHTML("afterbegin", `<div class="ha">
      <h1 class="sr">EzyDhandha: AI agents and automations for your business</h1>
      <nav class="ha-icons" aria-label="Kinds of business">
        <a href="/bots/" style="--t:#F2F2F2;--i:#171717"><span>${D.icon("list")}</span>All</a>
        ${kinds.map(k => `<a href="/${k[3]}/" style="--t:${k[5]};--i:${k[6]}"><span>${D.icon(k[4])}</span>${k[1]}</a>`).join("")}
      </nav>
      <div class="ha-hero">
      <ul class="ha-banners" aria-label="Featured">${banners.map(([t, s, to, img]) =>
        `<li><a href="${to}"><span><small>${s}</small><b>${t}</b><u>Watch demos</u></span><img src="/assets/img/${img}" alt=""></a></li>`).join("")}</ul></div>
      ${D.promo()}
      ${section("Categories", "/bots/", "See all", `<ul class="ha-cats">${kinds.map(k => `<li><a href="/bots/?c=${k[0]}">
        <h3>${D.icon(k[4])}<span>${k[2]}</span>›</h3><div>${of(k[0]).slice(0, 3).map(p => `<figure>${pic(p)}<figcaption>${p.name}</figcaption></figure>`).join("")}</div></a></li>`).join("")}</ul>`)}
      ${section("Start here", "/bots/", "See all", `<ul class="ha-strip">${["whatsapp-sales", "order-taking", "missed-call", "flat-shortlist", "chair-booking", "trial-class"].map(D.byId).map(small).join("")}</ul>`)}
      ${section("For online shops", "/bots/?c=ecommerce", "See all", `<ul class="ha-strip">${["product-photo", "cod-check", "returns", "cart-recovery", "size-finder"].map(D.byId).map(small).join("")}</ul>`)}
      ${section("How it works", "/how-it-works/", "See all", `<ol class="ha-steps">${steps.map(([i, t]) => `<li><a href="/how-it-works/"><span>${D.icon(i)}</span>${t}</a></li>`).join("")}</ol>`)}
      <a class="ha-about" href="/how-it-works/#faq">Common questions ${D.icon("arrow")}</a>
      <p class="ha-legal">© 2026 EzyDhandha. Built and delivered by Zariva AI.</p>
    </div>`);
  }

  if (page === "bots") {
    $(".head .brand").insertAdjacentHTML("beforebegin",
      `<a class="ha-back" href="/" aria-label="Back to home">${D.icon("arrow")}</a><b class="ha-title" id="ha-title">Categories</b>`);
    $("#matches").insertAdjacentHTML("beforebegin", `<div class="ha-chips" role="group" aria-label="Kind of business">
      <button type="button" data-kind="">All</button>${kinds.map(k => `<button type="button" data-kind="${k[0]}">${k[2]}</button>`).join("")}</div>`);
    $("#groups").insertAdjacentHTML("afterend", '<ul class="ha-list" id="ha-list"></ul>');
    const view = key => {
      const k = kinds.find(x => x[0] === key), list = $("#ha-list");
      document.body.classList.toggle("ha-listing", !!k);
      $("#ha-title").textContent = k ? k[2] : "Categories";
      $$("[data-kind]").forEach(b => b.setAttribute("aria-pressed", b.dataset.kind === (k ? k[0] : "")));
      list.innerHTML = k ? of(k[0]).map(p => `<li><a href="${D.link(p)}">${pic(p)}</a>
        <div><h2><a href="${D.link(p)}">${D.text(p.name)}</a></h2><p>${D.text(p.line)}</p><small>${p.own ? `About ₹${p.price.toLocaleString("en-IN")}` : "Price agreed first"}</small>${addButton(p)}</div></li>`).join("") : "";
      const url = new URL(location.href);
      if (k) url.searchParams.set("c", k[0]); else url.searchParams.delete("c");
      history.replaceState(history.state, "", url);
      D.renderCart?.();
    };
    $(".ha-chips").onclick = e => {
      const b = e.target.closest("[data-kind]");
      if (!b) return;
      const search = $("#search");
      if (search.value) { search.value = ""; search.dispatchEvent(new Event("input")); }
      view(b.dataset.kind);
      b.scrollIntoView({ block: "nearest", inline: "center" });
    };
    // typing searches every bot, so leave the single-business list
    $("#search").addEventListener("input", e => { if (e.target.value) view(""); });
    const asked = new URLSearchParams(location.search).get("c");
    view($("#search").value ? "" : asked);
    D.agents?.then(list => {
      if (!list.length) return;
      if (list.some(p => p.industry === "any")) {
        kinds.push(["any", "Any", "Any business"]);
        $(".ha-chips").insertAdjacentHTML("beforeend", '<button type="button" data-kind="any">Any business</button>');
      }
      const open = $("[data-kind][aria-pressed=true]")?.dataset.kind;
      if (!$("#search").value) view(open || asked);
    });
  }
  D.renderCart?.();
})();
