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
    <li><h3>Request a call</h3><p>Send your list to our team. We’ll call to agree on the work, price and timing.</p></li>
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

  const entry = p => `<a href="${D.link(p)}" data-go="${p.id}">
            ${D.pic(p, 72)}<span>${D.text(p.name)}<small>${D.text(p.line)}</small></span>${icon(p.own ? "arrow" : "play")}</a>`;

  // The page of an agent that an admin added in the shop
  function agent(p) {
    const rs = n => `₹${n.toLocaleString("en-IN")}`, t = D.text, kind = D.industries.find(i => i.id === p.industry);
    return `<a class="text-link" href="/bots/">All bots</a><h1>${t(p.name)}</h1><p class="lead">${t(p.line)}</p>
      <div class="agent-acts"><button class="btn primary" data-add="${p.id}">Add</button>${p.demo ? `<a class="btn ghost" href="${t(p.demo)}" target="_blank" rel="noopener noreferrer">Try the demo</a>` : ""}</div>
      <dl class="agent-facts"><div><dt>Price</dt><dd>About ${rs(p.price)}</dd></div><div><dt>Ready in</dt><dd>${p.days} ${p.days === 1 ? "day" : "days"}</dd></div>
        <div><dt>Running cost each month</dt><dd>${p.running ? rs(p.running) : "None"}</dd></div><div><dt>Made for</dt><dd>${kind ? t(kind.id === "ecommerce" ? "Online shops" : kind.name) : "Any business"}</dd></div></dl>
      <p class="fine">We confirm the final price and date before you pay anything.</p>
      <h2>What it does</h2><p class="agent-text">${t(p.what)}</p>
      <div class="ba" style="${D.paint(p)}"><div class="b"><h3>Before</h3><p>${t(p.before)}</p></div><div class="a"><h3>After</h3><p>${t(p.after)}</p></div></div>
      <dl class="agent-more">${[["You give us", p.need], ["Tools it connects to", p.tools], ["Data it reads", p.data], ["If it stops working", p.fails]].map(([k, v]) => `<div><dt>${k}</dt><dd>${t(v)}</dd></div>`).join("")}</dl>`;
  }
  async function showAgent() {
    await D.agents;
    const p = D.byId(new URLSearchParams(location.search).get("id")), box = $("#agent");
    if (p?.own) document.title = `${p.name} | EzyDhandha`;
    box.innerHTML = p?.own ? agent(p) : '<h1>This agent is not on sale</h1><p class="lead">It may have been taken off the shop. Look at the others.</p><a class="btn primary" href="/bots/">See all bots</a>';
    D.renderCart?.();
  }

  function catalog(shops, products) {
    return `<section class="wrap catalog"><h1>All bots</h1>
      <label class="search">${icon("search")}<input type="search" id="search" placeholder="Search by bot, task or business" aria-label="Search by bot, task or business" maxlength="100"></label>
      <p role="status" id="matches"></p>
      <div id="groups">${Object.entries(shops).map(([key,s]) => {
        const list = products(key);
        return `<section class="group" data-group="${key}">
          <h2><a href="/${s.path}/">${s.title}</a> <span>${list.length}</span></h2>
          ${list.map(entry).join("")}
          </section>`;
      }).join("")}</div></section>`;
  }

  function search(shops) {
    const input = $("#search");
    const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const scan = () => [...document.querySelectorAll(".group")].map(group => ({
      group, entries: [...group.querySelectorAll("[data-go]")].map(link => {
        const p = D.byId(link.dataset.go);
        const words = [shops[p.industry]?.title || "Any business", p.industry, p.name, p.line, p.problem, ...(p.aliases || [])];
        return { link, index: normalize(words.join(" ")) };
      })
    }));
    let groups = scan();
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
      $("#matches").textContent = total ? `${total} ${total === 1 ? "bot" : "bots"} · Choose one to see how it works` : "No matches. Try another task or ask Ezu.";
      const url = new URL(location.href);
      if (input.value) url.searchParams.set("q", input.value);
      else url.searchParams.delete("q");
      history.replaceState(history.state, "", url);
    };
    input.value = new URLSearchParams(location.search).get("q") || "";
    input.addEventListener("input", filter);
    filter();
    D.agents?.then(list => {
      if (!list.length) return;
      if (list.some(p => !shops[p.industry])) $("#groups").insertAdjacentHTML("beforeend", '<section class="group" data-group="any"><h2>Any business <span></span></h2></section>');
      for (const p of list) $(`[data-group="${shops[p.industry] ? p.industry : "any"}"]`).insertAdjacentHTML("beforeend", entry(p));
      groups = scan();
      filter();
    });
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
      case "agent": return '<section class="wrap agent" id="agent"><p role="status">Loading</p></section>';
      case "how-it-works": return guide();
      case "order": return "";
      case "home": return "";
      default: return shelf(choices, false);
    }
  };
  D.startPage = shops => {
    if ($("#shelf")) revealCards();
    if ($("#search")) search(shops);
    if ($("#agent")) showAgent();
  };
})();
