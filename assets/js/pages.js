(() => {
  const D = window.EZD, { icon } = D;
  const $ = s => document.querySelector(s);
  // The original neon tubes, lettering and metal corners.
  // The glass and light of the tube. Drawn once, used by every sign.
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <filter id="tube" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.1" result="b"/><feSpecularLighting in="b" surfaceScale="5" specularConstant=".95" specularExponent="17" lighting-color="#FFE3CF" result="s"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="l"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="l"/></feMerge></filter>
    ${["red", "flame", "amber", "silver"].map((c) => `<linearGradient id="tail-${c}" gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="330" y2="0"><stop offset="0" class="n-${c}"/><stop offset=".62" class="n-${c}"/><stop offset="1" stop-color="#fff"/></linearGradient>`).join("")}</svg>`);

  const sign = (word, c) => `<svg class="word" viewBox="0 0 300 210" aria-hidden="true"><g filter="url(#tube)"><text transform="rotate(-14 150 112)" x="148" y="130" text-anchor="middle" font-size="110">${word}</text><path d="M70 193C132 170 236 168 330 104" stroke="url(#tail-${c})"/></g></svg>`;
  const metal = '<i class="metal side"></i><i class="metal base"></i>';

  // Pixel strip in the corner of each card
  let dots = "";
  for (let i = 0, r = 7; i < 34 * 6; i++) { r = (r * 73 + 41) % 1009; if (r % 100 < 46) dots += `M${i % 34} ${Math.floor(i / 34)}h1v1h-1z`; }
  document.documentElement.style.setProperty("--bits", `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 34 6' shape-rendering='crispEdges'><path d='${dots}'/></svg>`)}")`);

  function card(p, hidden) {
    const art = D.cardArt[p.scene];
    if (art) return `<article class="item object-card" ${hidden ? "hidden" : ""}>
      <a class="object-cover cover-${p.scene}" href="${D.link(p)}" data-go="${p.id}" aria-label="Watch the ${p.name} demo">
        ${art(p.demo)}<span class="object-play">${icon("play")}</span>
      </a>
      <div class="object-copy"><h3>${p.name}</h3><p>${p.line}</p>
        <button class="btn small primary" data-add="${p.id}">Add</button>
      </div></article>`;
    return `<article class="neon item" data-c="${p.color}" ${hidden ? "hidden" : ""}>
      <a class="sign" href="${D.link(p)}" data-go="${p.id}" aria-label="Watch the ${p.name} demo">
        ${sign(p.sign, p.color)}<span class="watch">Watch demo<span class="lens">${icon("play")}</span></span>
      </a>
      <div class="low"><i class="bits"></i><h3>${p.name}</h3><p>${p.line}</p>
        <div class="item-foot"><button class="btn small primary" data-add="${p.id}">Add</button></div>
      </div>${metal}</article>`;
  }

  function shelf(items, home) {
    const limited = !home && items.length > 6;
    return `<section class="night gallery" id="products"><div class="wrap">
      <div class="section-title"><h2>${home ? "Start here" : "Choose your bots"}</h2>
        <a class="text-link" href="/bots/">See all ${D.products.length} ${icon("arrow")}</a>
      </div>
      <div class="shelf" id="shelf">${items.map((p,i) => card(p, limited && i >= 6)).join("")}</div>
      ${limited ? `<button class="btn ghost" id="show-all" aria-controls="shelf">Show all ${items.length} ${icon("down")}</button>` : ""}
      ${home ? "" : '<p class="order-line">Get a quote for your business. <button data-order>Review your order</button></p>'}
    </div></section>`;
  }

  const steps = `<ol class="steps">
    <li><h3>Choose your bots</h3><p>Watch a demo, then add the bots you want.</p></li>
    <li><h3>Request a call</h3><p>Send your list on WhatsApp. We’ll call to agree on the work, price and timing.</p></li>
    <li><h3>Get set up</h3><p>We connect your tools, test the bots and train your team.</p></li>
  </ol>`;
  const summary = `<section class="wrap overview" id="how">
    <div class="section-title"><h2>How it works</h2><a class="text-link" href="/how-it-works/">Details ${icon("arrow")}</a></div>${steps}</section>`;

  function guide() {
    return `<section class="wrap guide"><h1>How it works</h1>
      <p class="lead">Choose a job you want help with. A bot can answer a customer using your rules or handle a routine task, like updating an order list.</p>
      ${steps}
      <section id="payment"><h2>How you pay</h2>
        <p class="lead">Your quote depends on the bots you choose and the changes you need. Sending a request costs nothing.</p>
        <div class="split-bar"><span><b>50%</b> to start</span><span><b>50%</b> on delivery</span></div>
        <p class="fine">Ask about hosting, AI usage and optional monthly support before you agree to the quote.</p>
      </section>
      <section id="compare"><h2>Store or agency?</h2>
        <div class="table-box"><table>
          <thead><tr><th scope="col">Step</th><th scope="col" class="us">EzyDhandha</th><th scope="col">Typical agency</th></tr></thead>
          <tbody>
            <tr><th scope="row">Getting started</th><td class="us">Try a demo for your business.</td><td>Explain the project on a call.</td></tr>
            <tr><th scope="row">What you buy</th><td class="us">An existing bot fitted to your rules.</td><td>A custom development project.</td></tr>
            <tr><th scope="row">Adding more</th><td class="us">Pick another bot from the store.</td><td>Discuss a new scope of work.</td></tr>
          </tbody>
        </table></div>
      </section>
      <section class="faq" id="faq"><h2>Common questions</h2>
        <div class="cards">${D.faq().map(([q,a]) => `<details class="g-card"><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>
      </section>
      <a class="btn primary" href="/bots/">Find a bot ${icon("arrow")}</a>
    </section>`;
  }

  function catalog(shops, products) {
    return `<section class="wrap catalog"><h1>All bots</h1>
      <label class="search">${icon("search")}<input type="search" id="search" placeholder="Search by bot, task or business" aria-label="Search by bot, task or business" maxlength="100"></label>
      <p role="status" id="matches"></p>
      <div id="groups">${Object.entries(shops).map(([key,s]) => {
        const list = products(key);
        return `<section class="group" data-group="${key}">
          <h2><a href="/${s.path}/">${s.title}</a> <span>${list.length}</span></h2>
          ${list.map(p => `<a href="${D.link(p)}" data-go="${p.id}" style="${D.paint(p)}">
            <span class="tile">${icon(p.icon)}</span><span>${p.name}<small>${p.line}</small></span>${icon("play")}</a>`).join("")}
          </section>`;
      }).join("")}</div></section>`;
  }

  function search(shops) {
    const input = $("#search");
    const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const groups = [...document.querySelectorAll(".group")].map(group => ({
      group, entries: [...group.querySelectorAll("[data-go]")].map(link => {
        const p = D.byId(link.dataset.go);
        const words = [shops[p.industry].title, p.industry, p.name, p.line, p.problem, ...(p.aliases || [])];
        return { link, index: normalize(words.join(" ")) };
      })
    }));
    const filter = () => {
      const tokens = normalize(input.value).split(" ");
      let total = 0;
      for (const {group,entries} of groups) {
        let count = 0;
        for (const {link,index} of entries) {
          link.hidden = !tokens.every(word => index.includes(word));
          if (!link.hidden) count++;
        }
        group.hidden = count === 0;
        group.querySelector("h2 span").textContent = count;
        total += count;
      }
      $("#matches").textContent = total ? `${total} ${total === 1 ? "bot" : "bots"} · Choose one to watch a demo` : "No matches. Try another task or ask Ezu.";
      const url = new URL(location.href);
      if (input.value) url.searchParams.set("q", input.value);
      else url.searchParams.delete("q");
      history.replaceState(history.state, "", url);
    };
    input.value = new URLSearchParams(location.search).get("q") || "";
    input.addEventListener("input", filter);
    filter();
  }

  function revealCards() {
    const cards = [...document.querySelectorAll("#shelf .item")];
    const signs = cards.filter(card => card.classList.contains("neon"));
    const fit = () => signs.forEach(sign => {
      if (sign.hidden) return;
      const text = sign.querySelector(".word text");
      text.setAttribute("font-size", 100);
      text.setAttribute("font-size", Math.min(172, 29200 / text.getComputedTextLength()));
    });
    fit();
    document.fonts.ready.then(fit);
    const eye = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("lit");
      eye.unobserve(entry.target);
    }));
    cards.forEach(card => eye.observe(card));
    const more = $("#show-all");
    if (more) more.onclick = () => {
      const first = cards.find(card => card.hidden);
      cards.forEach(card => card.hidden = false);
      more.remove();
      fit();
      first.querySelector("a").focus({ preventScroll: true });
      first.scrollIntoView({ block: "start" });
    };
  }

  D.pageContent = (page, shops, products, choices) => {
    switch (page) {
      case "bots": return catalog(shops, products);
      case "how-it-works": return guide();
      case "order": return "";
      case "home": return shelf(products("ecommerce").slice(0,3), true) + summary;
      default: return shelf(choices, false);
    }
  };
  D.startPage = shops => {
    if ($("#shelf")) revealCards();
    if ($("#search")) search(shops);
  };
})();
