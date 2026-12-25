(function () {
  const D = window.EZD, icon = D.icon;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const byId = (id) => D.products.find((p) => p.id === id);
  const inInd = (id) => D.products.filter((p) => p.industry === id);
  const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
  const store = {
    get(k, f) { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch (e) { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const isOpen = (p) => D.industries.find((i) => i.id === p.industry).open;
  const priceText = (p) => p.price ? inr(p.price) : isOpen(p) ? "Price agreed before we start" : "Opening next, ask us about it";
  const paint = (p) => { const [c, d, o, l] = D.colors[p.color]; return `--c:${c};--d:${d};--o:${o};--p:${l}`; };

  D.logoMark = '<img src="assets/logo.svg" alt="" width="30" height="30">';

  let industry = "ecommerce";
  let current = byId("whatsapp-sales");
  let example = 0; // some products have two demos
  const clip = () => current.examples ? { ...current, ...current.examples[example] } : current;
  let cart = store.get("ezd-cart", []).filter(byId);

  /* ---------- small fixed icons ---------- */
  $("#announce-close").innerHTML = icon("close");
  $("#cart-icon").innerHTML = icon("cart");
  $("#announce-close").onclick = () => $("#announce").remove();
  $(".skip").addEventListener("click", () => $("#demo").focus({ preventScroll: true }));

  const setTheme = (t) => {
    document.documentElement.dataset.theme = t;
    $("#theme").innerHTML = icon(t === "dark" ? "sun" : "moon");
    $("meta[name=theme-color]").content = t === "dark" ? "#000000" : "#F0F0F1";
    try { localStorage.setItem("ezd-theme", t); } catch (e) {}
  };
  setTheme(document.documentElement.dataset.theme);
  $("#theme").onclick = () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

  let toastTimer;
  const toast = (m) => {
    const el = $("#toast");
    el.textContent = m; el.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
  };

  /* ---------- demo console ---------- */
  let ended = false;
  const player = D.Player($("#stage"), (s) => {
    ended = s.t >= s.end;
    const clock = (ms) => `0:${String(Math.round(ms / 1000)).padStart(2, "0")}`;
    if (document.activeElement !== $("#scrub") || s.playing) $("#scrub").value = s.t / s.end * 1000;
    $("#scrub").style.setProperty("--v", s.t / s.end);
    $("#scrub").setAttribute("aria-valuetext", clock(s.t));
    $("#time").textContent = `${clock(s.t)} / ${clock(s.end)}`;
    const label = s.playing ? "Pause demo" : ended ? "Play demo again" : "Play demo";
    const b = $("#play");
    if (b.getAttribute("aria-label") !== label) {
      b.setAttribute("aria-label", label);
      b.innerHTML = icon(s.playing ? "pause" : ended ? "replay" : "play");
    }
    $$("#beats li").forEach((li, i) => {
      li.classList.toggle("now", i === s.beat);
      li.classList.toggle("past", i < s.beat);
      const from = s.beats[i], to = s.beats[i + 1] || s.end;
      li.querySelector("i").style.setProperty("--p", Math.max(0, Math.min(1, (s.t - from) / (to - from))));
    });
  });

  const segHTML = (withCount) => D.industries.map((i) =>
    `<button type="button" data-ind="${i.id}" aria-pressed="${i.id === industry}">${i.name}</button>`).join("");
  $("#head-industries").innerHTML = segHTML();
  $("#demo-industries").innerHTML = segHTML();

  function renderPicks() {
    $("#picks").innerHTML = inInd(industry).map((p) =>
      `<button type="button" class="pick" data-pick="${p.id}" style="${paint(p)}" aria-pressed="${p === current}">
        <span class="tile">${icon(p.icon)}</span><span><b>${p.problem}</b><small>${p.name}</small></span></button>`).join("");
  }

  function show(p, play, ex = 0) {
    current = p; example = ex;
    const c = clip();
    $("#examples").hidden = !p.examples;
    $("#examples").innerHTML = (p.examples || []).map((x, i) => `<button type="button" data-example="${i}" aria-pressed="${i === ex}">${x.label}</button>`).join("");
    $("#stage").classList.toggle("has-examples", !!p.examples);
    if (p.industry !== industry) { industry = p.industry; renderPicks(); }
    $$("[data-ind]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.ind === industry));
    $$("[data-pick]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.pick === p.id));
    const list = $("#picks"), on = $(`[data-pick="${p.id}"]`, list);
    if (on) list.scrollTo({ top: on.offsetTop - list.offsetTop - 60, left: on.offsetLeft - list.offsetLeft - 16, behavior: calm ? "auto" : "smooth" });

    $("#window").style.cssText = paint(p);
    $("#demo-name").textContent = p.name;
    $("#stage").setAttribute("aria-label", `Demo of ${p.name}. ${c.beats.join(". ")}.`);
    $("#beats").innerHTML = c.beats.map((b, i) => `<li><button type="button" data-beat="${i}"><i></i>${b}</button></li>`).join("");
    $("#view-words").innerHTML = `<p class="big">${p.line}</p>
      <div class="ba"><div class="b"><h4>Before</h4><p>${p.before}</p></div><div class="a"><h4>After</h4><p>${p.after}</p></div></div>
      <dl><div><dt>You give us</dt><dd>${p.need}</dd></div><div><dt>You get</dt><dd>${p.get}</dd></div></dl>`;
    $("#price-label").textContent = isOpen(p) ? "Price" : "Status";
    $("#price-value").textContent = p.price ? inr(p.price) + (p.days ? `, ready in ${p.days} days` : "") : isOpen(p) ? "Agreed before we start" : "Opening next, ask us";

    const all = inInd(industry), i = all.indexOf(p);
    const next = [1, 2, 3].map((n) => all[(i + n) % all.length]).filter((x, n, a) => x !== p && a.indexOf(x) === n);
    $("#more").innerHTML = next.map((x) => `<button type="button" data-go="${x.id}" style="${paint(x)}"><span class="tile">${icon(x.icon)}</span>${x.problem}</button>`).join("");

    renderAdd();
    player.load(c);
    if (calm) player.seek(player.end);
    else if (play) player.play();
  }

  function renderAdd() {
    const has = cart.includes(current.id);
    $("#add").innerHTML = has ? icon("check") + "In your order" : icon("plus") + "Add to order";
    $("#add").setAttribute("aria-pressed", has);
    $("#again").innerHTML = icon("replay") + "Play again";
  }

  function setView(v) {
    $$("[data-view]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === v));
    $("#view-demo").hidden = v !== "demo";
    $("#view-words").hidden = v !== "words";
    if (v === "words") player.pause();
  }
  const toWindow = () => {
    // Bring the shop window into view, below the sticky bars
    // On phones go straight to the moving picture, so all of it fits between the two bars
    const y = innerWidth < 621 && !$("#view-demo").hidden ? $(current.examples ? "#examples" : ".stage-box").getBoundingClientRect().top + scrollY - (current.examples ? 70 : 60) : $("#window").getBoundingClientRect().top + scrollY - 132;
    if (D.lenis) D.lenis.scrollTo(y); else scrollTo({ top: y, behavior: calm ? "auto" : "smooth" });
  };

  $("#play").onclick = () => {
    if (calm) return player.seek(player.end);
    player.playing ? player.pause() : player.play();
  };
  $("#scrub").oninput = (e) => { const v = e.target.value; player.pause(); player.seek(player.end * v / 1000); };
  $("#again").onclick = () => { setView("demo"); player.load(clip()); calm ? player.seek(player.end) : player.play(); if (innerWidth < 960) toWindow(); };
  $("#add").onclick = () => toggle(current.id);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ind],[data-pick],[data-go],[data-view],[data-add],[data-remove],[data-beat],[data-example]");
    if (!b) return;
    const s = b.dataset;
    if (s.ind) { setView("demo"); show(inInd(s.ind)[0], true); if (innerWidth < 960 || !b.closest("#demo-industries")) toWindow(); }
    if (s.pick) { setView("demo"); show(byId(s.pick), true); if (innerWidth < 960) toWindow(); }
    if (s.go) { setView("demo"); show(byId(s.go), true); toWindow(); }
    if (s.view) setView(s.view);
    if (s.beat) { player.chapter(+s.beat); if (!calm) player.play(); }
    if (s.example) { show(current, true, +s.example); $(`[data-example="${s.example}"]`).focus({ preventScroll: true }); }
    if (s.add) toggle(s.add);
    if (s.remove) toggle(s.remove);
  });

  /* ---------- neon cards: the shelf and the shops ---------- */
  // The glass and light of the tube. Drawn once, used by every sign.
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <filter id="tube" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.1" result="b"/><feSpecularLighting in="b" surfaceScale="5" specularConstant=".95" specularExponent="17" lighting-color="#C8C7FF" result="s"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="l"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="l"/></feMerge></filter>
    <filter id="wet" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".008 .13" numOctaves="2" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="26" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1 1.8"/></filter>
    ${["red", "flame", "amber", "silver"].map((c) => `<linearGradient id="tail-${c}" gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="330" y2="0"><stop offset="0" class="n-${c}"/><stop offset=".62" class="n-${c}"/><stop offset="1" stop-color="#fff"/></linearGradient>`).join("")}</svg>`);

  const sign = (word, c) => `<svg class="word" viewBox="0 0 300 210" aria-hidden="true"><g filter="url(#tube)"><text transform="rotate(-14 150 112)" x="148" y="130" text-anchor="middle" font-size="110">${word}</text><path d="M70 193C132 170 236 168 330 104" stroke="url(#tail-${c})"/></g></svg>`;
  const metal = '<i class="metal side"></i><i class="metal base"></i>';

  // Pixel strip in the corner of each card
  let dots = "";
  for (let i = 0, r = 7; i < 34 * 6; i++) { r = (r * 73 + 41) % 1009; if (r % 100 < 46) dots += `M${i % 34} ${Math.floor(i / 34)}h1v1h-1z`; }
  document.documentElement.style.setProperty("--bits", `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 6' shape-rendering='crispEdges'><path d='${dots}'/></svg>`)}")`);

  $("#shelf").innerHTML = inInd("ecommerce").map((p) => `<article class="neon item" data-c="${p.color}">
      <button type="button" class="sign" data-go="${p.id}" aria-label="Watch the ${p.name} demo">${sign(p.sign, p.color)}<span class="watch">Watch demo<span class="lens">${icon("play")}</span></span></button>
      <div class="low"><i class="bits"></i><h3>${p.name}</h3><p>${p.line}</p>
      <div class="item-foot"><small>${p.price ? inr(p.price) : "Price agreed first"}${p.days ? `<br>Ready in ${p.days} days` : ""}</small>
      <button type="button" class="btn small" data-add="${p.id}"></button></div></div>${metal}</article>`).join("");

  /* ---------- the neon street ---------- */
  const looks = { ecommerce: "red", restaurant: "flame", clinic: "silver", realestate: "amber" };
  const sees = {
    ecommerce: "Product photos, sales automation and ad research",
    restaurant: "Order-taking agents and customer support",
    clinic: "Appointments and patient enquiries",
    realestate: "Lead sorting and automatic follow-ups"
  };
  // Roof and window drawing of each shop. "tb" is coloured tube, "tw" is white tube.
  const scallops = "M24 126" + "a21 19 0 0 0 42 0".repeat(6);
  const stripes = [1, 2, 3, 4, 5].map((i) => `M${44 + i * 35.3} 88L${24 + i * 42} 126`).join("");
  const roof = {
    ecommerce: `<path class="tb" d="M44 88H256L276 126H24z${scallops}"/><path class="tw" d="${stripes}"/>`,
    restaurant: `<path class="tb" d="M24 126Q150 44 276 126z"/><path class="tw" d="M54 126Q150 74 246 126M46 142v.1M81 142v.1M116 142v.1M150 142v.1M184 142v.1M219 142v.1M254 142v.1" />`,
    clinic: `<path class="tb" d="M36 92H264q12 0 12 12v10q0 12-12 12H36q-12 0-12-12v-10q0-12 12-12z"/><path class="tw" d="M44 109H256"/>`,
    realestate: `<path class="tb" d="M18 126L150 66 282 126zM216 95V72h22v33"/><circle class="tw" cx="150" cy="102" r="10"/>`
  };
  const inside = {
    ecommerce: '<path class="tb" d="M91 206h48l5 42H86z"/><path class="tw" d="M103 214v-14a12 12 0 0124 0v14"/>',
    restaurant: '<path class="tb" d="M81 216h68q-2 32-34 32t-34-32z"/><path class="tw" d="M100 205q-6-7 0-14M115 205q-6-7 0-14M130 205q-6-7 0-14"/>',
    clinic: '<path class="tb" d="M115 251c-29-18-35-32-35-42a17.500 17.500 0 0135-6 17.500 17.500 0 0135 6c0 10-6 24-35 42z"/><path class="tw" d="M88 219h14l6-11 9 23 7-16 4 4h14"/>',
    realestate: '<circle class="tb" cx="92" cy="217" r="14"/><path class="tb" d="M106 217h45M138 217v12M150 217v15"/><circle class="tw" cx="92" cy="217" r="4"/>'
  };
  $("#street").innerHTML = D.industries.map((ind) => `<button type="button" class="shop ${ind.open ? "open" : ""}" data-ind="${ind.id}" data-c="${looks[ind.id]}">
      <svg class="front" viewBox="0 0 300 302" aria-hidden="true"><g id="front-${ind.id}"><g filter="url(#tube)">
        <text class="name" x="150" y="46" data-fit="236" data-max="50">${ind.name}</text>${roof[ind.id]}
        <rect class="pane" x="58" y="170" width="114" height="92" rx="7"/><path class="tb" d="M38 146V300M262 146V300"/>
        <path class="tw" d="M65 170h100q7 0 7 7v78q0 7-7 7H65q-7 0-7-7v-78q0-7 7-7zM190 300V177q0-7 7-7h41q7 0 7 7V300M199 246v13"/>${inside[ind.id]}
        <text class="hang" x="218" y="216">${ind.open ? "Open" : "Soon"}</text></g></g></svg>
      <span class="kerb"></span>
      <svg class="wet" viewBox="0 0 300 92" aria-hidden="true"><use href="#front-${ind.id}" transform="matrix(1 0 0 -.62 0 188)"/></svg>
      <span class="shop-t"><b><span class="sr">${ind.name}: </span>${ind.open ? "Open now" : "Opening next"}</b><span>${sees[ind.id]}</span><u>Watch demos</u></span></button>`).join("");

  // Words are sized to their sign. On the shelf they run a little past both edges of the card.
  const fit = () => $$(".word text, [data-fit]").forEach((t) => {
    t.setAttribute("font-size", 100);
    t.setAttribute("font-size", Math.min(t.dataset.max || 172, 100 * (t.dataset.fit || 318) / t.getComputedTextLength()));
  });
  fit();
  if (document.fonts) ["Arizonia", "Gruppo"].forEach((f) => document.fonts.load(`100px "${f}"`).then(fit, () => {}));

  // Each sign switches on once, when it is first seen
  if (calm || !window.IntersectionObserver) $$(".neon, .shop").forEach((n) => n.classList.add("lit"));
  else {
    const eye = new IntersectionObserver((es) => es.filter((e) => e.isIntersecting).forEach((e, i) => {
      eye.unobserve(e.target);
      setTimeout(() => e.target.classList.add("lit"), i * 130);
    }), { threshold: .3 });
    $$(".neon, .shop").forEach((n) => eye.observe(n));
  }

  /* ---------- order ---------- */
  function toggle(id) {
    const p = byId(id), had = cart.includes(id);
    cart = had ? cart.filter((x) => x !== id) : [...cart, id];
    store.set("ezd-cart", cart);
    renderCart();
    toast(had ? `${p.name} removed from your order` : `${p.name} added to your order`);
  }

  function message() {
    const items = cart.map(byId);
    const biz = $("#biz").value.trim(), note = $("#note").value.trim();
    return [
      items.length ? "Hello EzyDhandha, I would like to order:" : "Hello EzyDhandha, I need help choosing the right AI for my business.",
      ...items.map((p, i) => `${i + 1}. ${p.name}`),
      biz && `Business: ${biz}`,
      note && `Details: ${note}`,
      $("#support").checked && "Please tell me about monthly support too.",
      items.length && "Please share the price and delivery time."
    ].filter(Boolean).join("\n");
  }

  function renderMessage() {
    const m = message();
    $("#preview").textContent = m;
    $("#send").href = `https://wa.me/${D.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(m)}`;
  }

  function renderCart() {
    const items = cart.map(byId), n = items.length;
    $("#cart-count").hidden = !n; $("#cart-count").textContent = n;
    $("#cart-btn").setAttribute("aria-label", `Your order, ${n} ${n === 1 ? "item" : "items"}`);
    $("#order-count").textContent = n ? `${n} ${n === 1 ? "product" : "products"} chosen` : "Nothing chosen yet";
    $("#order-items").innerHTML = n
      ? items.map((p) => `<li style="${paint(p)}"><span class="tile">${icon(p.icon)}</span><span><b>${p.name}</b><small>${priceText(p)}</small></span><button type="button" class="icon-btn bare" data-remove="${p.id}" aria-label="Remove ${p.name}">${icon("close")}</button></li>`).join("")
      : `<li class="none"><p>Add a product from the shelf, or just describe your problem and we will suggest one.</p><a class="btn ghost" href="#products">Go to the shelf</a></li>`;
    const priced = n && items.every((p) => p.price), sum = priced ? items.reduce((a, p) => a + p.price, 0) : 0;
    $("#half-1").textContent = priced ? inr(sum / 2) : ""; $("#half-2").textContent = priced ? inr(sum / 2) : "";
    $("#order-total").textContent = priced ? `Total ${inr(sum)}, before any special changes.` : "We agree the full price with you first. Work starts only after you say yes.";
    $$("[data-add]").forEach((b) => {
      const on = cart.includes(b.dataset.add), name = byId(b.dataset.add).name;
      b.innerHTML = on ? icon("check") + "Added" : "Add";
      b.setAttribute("aria-label", on ? `Remove ${name} from your order` : `Add ${name} to your order`);
      b.setAttribute("aria-pressed", on);
    });
    renderAdd(); renderMessage();
  }
  ["#biz", "#note", "#support"].forEach((s) => $(s).addEventListener("input", renderMessage));
  $("#copy").onclick = async () => {
    try { await navigator.clipboard.writeText(message()); toast("Message copied"); }
    catch (e) {
      getSelection().selectAllChildren($("#preview"));
      toast("Message selected. Press Ctrl + C to copy it");
    }
  };

  /* ---------- footer ---------- */
  const cols = D.industries.map((i) => [i.name, inInd(i.id)]);
  $("#foot-cols").innerHTML = cols.map(([n, ps]) => `<div><h3>${n}</h3><ul>${ps.map((p) => `<li><button type="button" data-go="${p.id}">${p.name}</button></li>`).join("")}</ul></div>`).join("");

  // The big logo runs from edge to edge and a soft light follows the pointer across it.
  // After "Footer Wordmark" by vora-aryan on 21st.dev.
  const mark = $("#wordmark");
  mark.addEventListener("pointermove", (e) => {
    const r = mark.getBoundingClientRect();
    mark.classList.remove("sweep");
    mark.style.setProperty("--wx", `${e.clientX - r.left}px`); mark.style.setProperty("--wy", `${e.clientY - r.top}px`);
  });
  if (calm || !window.IntersectionObserver) mark.classList.add("shown");
  else {
    const see = new IntersectionObserver(([e]) => { if (e.isIntersecting) { mark.classList.add("shown", "sweep"); see.disconnect(); } }, { threshold: .25 });
    see.observe(mark);
  }

  const clock = () => { $("#foot-time").textContent = `India ${new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date())}`; };
  clock(); setInterval(clock, 15000);
  $("#to-top").onclick = () => D.lenis ? D.lenis.scrollTo(0) : scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });

  /* ---------- current section in the sub menu ---------- */
  const links = $$(".subnav a"), secs = links.map((a) => $(a.getAttribute("href")));
  let ticking = false;
  const spy = () => {
    ticking = false;
    let on = -1;
    // Sections are not in menu order guarantees, so take the lowest one already passed
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top < 180 && (on < 0 || s.offsetTop > secs[on].offsetTop)) on = i; });
    links.forEach((a, i) => { i === on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });

  /* ---------- start ---------- */
  renderPicks(); show(current, false); renderCart(); spy();
  if (!calm) {
    // The first demo starts by itself once, when it is actually visible
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); if (!player.playing && !ended) player.play(); }
    }, { threshold: 0.25 });
    setTimeout(() => io.observe($("#stage")), 2200); // after the preloader
  }
  D.player = player;

  // For the chat helper
  D.cart = () => cart;
  D.toggle = toggle;
  D.show = (id) => { setView("demo"); show(byId(id), true); toWindow(); };
  D.goTo = (s) => D.lenis ? D.lenis.scrollTo(s, { offset: innerWidth < 621 ? -74 : -130 }) : $(s).scrollIntoView();
})();
