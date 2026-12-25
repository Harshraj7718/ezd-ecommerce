(() => {
  const D = window.EZD, { icon } = D;
  const $ = s => document.querySelector(s);
  function card(p, hidden) {
    const art = D.cardArt[p.scene];
    return `<article class="item object-card" ${hidden ? "hidden" : ""}>
      <a class="object-cover card-link" href="${D.link(p)}" data-go="${p.id}" aria-label="Watch the ${p.name} demo">
        <div class="object-cover cover-${p.scene}" aria-hidden="true">${art(p.demo)}</div><span class="object-play">${icon("play")}</span>
      </a>
      <div class="object-copy"><h3>${p.name}</h3><p>${p.line}</p>
        <button class="btn small primary" data-add="${p.id}">Add</button>
      </div></article>`;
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
      <p class="lead">See how a shop <a href="${D.link(D.byId("size-finder"))}">helps a customer pick a size</a> or a restaurant <a href="${D.link(D.byId("order-taking"))}">turns a message into a kitchen ticket</a>.</p>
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
          ${list.map(p => `<a href="${D.link(p)}" data-go="${p.id}">
            <img class="catalog-art" src="/assets/img/cards/${p.id}.jpg" width="72" height="72" alt="" loading="lazy"><span>${p.name}<small>${p.line}</small></span>${icon("play")}</a>`).join("")}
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
      first.querySelector("a").focus({ preventScroll: true });
      first.scrollIntoView({ block: "start" });
    };
  }

  D.pageContent = (page, shops, products, choices) => {
    switch (page) {
      case "bots": return catalog(shops, products);
      case "how-it-works": return guide();
      case "order": return "";
      case "home": return shelf(["drop-alerts", "table-booking", "site-visit-booking"].map(D.byId), true) + summary;
      default: return shelf(choices, false);
    }
  };
  D.startPage = shops => {
    if ($("#shelf")) revealCards();
    if ($("#search")) search(shops);
  };
})();
