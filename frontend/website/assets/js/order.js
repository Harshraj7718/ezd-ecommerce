(() => {
  const D = window.EZD;
  const $ = (s) => document.querySelector(s);
  const inline = /^\/order(?:\/index\.html|\/)?$/.test(location.pathname);
  const key = "ezd-cart", draftKey = "ezd-order-draft";
  const add = $("#add"), cartButton = $("#cart-btn");
  const number = D.whatsapp.replace(/\D/g, "");

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(saved)) return [...new Set(saved.filter(D.byId))];
    } catch {}
    return [];
  }
  // Agents added by an admin arrive a moment later. Until then their places in the cart are kept, not dropped.
  let late = [];
  if (D.agents) try { late = JSON.parse(localStorage.getItem(key)).filter(id => /^ez-\d+$/.test(id) && !D.byId(id)); } catch {}
  let cart = readCart();
  let declined;

  const title = inline ? "h1" : "h2";
  const content = `
    <div class="checkout panel" id="order">
      <div class="checkout-head">
        <${title} id="order-title" tabindex="-1">Your order</${title}>
        ${inline ? "" :
          `<button type="button" class="icon-btn bare" id="order-close" aria-label="Close order" autofocus>${D.icon("close")}</button>`}
      </div>
      <p class="checkout-intro">Request a free quote. We’ll call to discuss price and timing.</p>
      <ul id="order-items" aria-label="Bots in your order"></ul>
      <label class="checkout-check"><input id="support" type="checkbox"> Ask about monthly support</label>
      <details id="order-details">
        <summary>Business details <span>(optional)</span></summary>
        <label for="biz">Business name</label>
        <input id="biz" type="text" autocomplete="organization" maxlength="80">
        <label for="note">Anything we should know?</label>
        <textarea id="note" rows="2" maxlength="500" placeholder="Tell us what you need or when to call"></textarea>
      </details>
      <details id="order-message">
        <summary>Preview message</summary>
        <pre id="preview"></pre>
        <button type="button" class="btn ghost" id="copy">Copy message</button>
        <span role="status" id="copy-status"></span>
      </details>
      <div class="checkout-send">
        <a class="btn primary" id="send" aria-describedby="send-help" target="_blank" rel="noopener noreferrer">${D.icon("chat")} Send on WhatsApp</a>
        <p id="send-help">${number ? "Review the message in WhatsApp before sending." : "Choose the recipient in WhatsApp before sending."}</p>
      </div>
    </div>`;
  $("#order-root").innerHTML = inline ? content :
    `<dialog id="order-sheet" aria-labelledby="order-title">${content}</dialog>`;

  const sheet = $("#order-sheet");
  const items = $("#order-items");
  const send = $("#send");
  const note = $("#note"), biz = $("#biz"), support = $("#support");
  // Keep optional details in this tab only, separate from the saved product IDs.
  function restoreDraft() {
    try {
      const draft = JSON.parse(sessionStorage.getItem(draftKey)) || {};
      note.value = draft.note || "";
      biz.value = draft.biz || "";
      support.checked = draft.support === true;
    } catch {}
  }
  function saveDraft() {
    const draft = { biz: biz.value, note: note.value, support: support.checked };
    try { sessionStorage.setItem(draftKey, JSON.stringify(draft)); } catch {}
    renderMessage();
  }

  // A demo can be included in a draft without adding it to the saved cart.
  function selected() {
    const suggestion = items.querySelector("input:checked");
    return suggestion ? [...cart, suggestion.value] : cart;
  }

  function renderMessage() {
    const ids = selected();
    const message = [
      ids.length ? "Hello EzyDhandha, I would like a quote for:" : "Hello EzyDhandha, can you help me choose a bot?",
      ...ids.map((id, i) => `${i + 1}. ${D.byId(id).name}`),
      biz.value.trim() && `Business: ${biz.value.trim()}`,
      note.value.trim() && `Details: ${note.value.trim()}`,
      support.checked && "Please tell me about monthly support too.",
      "Please contact me to arrange a call and discuss pricing and delivery."
    ].filter(Boolean).join("\n");
    $("#order-details summary span").textContent = biz.value.trim() || note.value.trim() ? "(added)" : "(optional)";
    $("#preview").textContent = message;
    $("#copy-status").textContent = "";
    send.href = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }

  function row(p, suggestion = false) {
    const industry = D.industries.find(ind => ind.id === p.industry) || { name: "Any business" };
    return `<li>
      ${D.pic(p, 54)}
      <span><b>${D.text(p.name)}</b><small>${industry.id === "ecommerce" ? "Online shops" : industry.name}</small></span>
      ${suggestion ?
        `<label><input type="checkbox" value="${p.id}" aria-label="Include ${D.text(p.name)}" ${cart.length || declined === p.id ? "" : "checked"}></label>` :
        `<button type="button" class="icon-btn bare" data-remove="${p.id}" aria-label="Remove ${D.text(p.name)}">${D.icon("close")}</button>`}
    </li>`;
  }

  function renderAdd() {
    const p = D.current();
    add.removeAttribute("aria-label");
    add.removeAttribute("aria-haspopup");
    if (inline) {
      add.textContent = cart.length ? "Browse more bots" : "Browse bots";
    } else if (p && !cart.includes(p.id)) {
      add.textContent = `Add ${p.name}`;
      // Leave room on both sides of the label, including with fallback fonts.
      const label = document.createRange();
      label.selectNodeContents(add);
      if (label.getBoundingClientRect().width + 20 > add.clientWidth) {
        add.textContent = "Add to order";
        add.setAttribute("aria-label", `Add to order: ${p.name}`);
      }
    } else {
      add.setAttribute("aria-haspopup", "dialog");
      add.textContent = cart.length ? `Review order (${cart.length})` : "Order now";
    }
  }

  function renderCart() {
    const p = D.current(), count = cart.length;
    $("#cart-count").textContent = count;
    $("#cart-count").hidden = !count;
    cartButton.setAttribute("aria-label", `Your order, ${count} ${count === 1 ? "bot" : "bots"}`);
    for (const b of document.querySelectorAll("[data-add]")) {
      const product = D.byId(b.dataset.add), on = cart.includes(product.id);
      b.innerHTML = on ? D.icon("check") + "Added" : "Add";
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", on ? `Remove ${product.name} from your order` : `Add ${product.name} to your order`);
    }
    items.innerHTML = cart.map((id) => row(D.byId(id))).join("") +
      (p && !cart.includes(p.id) ? row(p, true) : "");
    if (!items.children.length) {
      items.innerHTML = '<li>No bots selected. Ask us to help you choose or browse the demos.</li>';
    }
    renderAdd();
    renderMessage();
  }

  function toggle(id) {
    if (!D.byId(id)) return;
    const remove = cart.includes(id);
    cart = remove ? cart.filter((item) => item !== id) : [...cart, id];
    try { localStorage.setItem(key, JSON.stringify([...cart, ...late])); } catch {}
    // Removing the last bot must not add another bot to the draft.
    declined = remove && !cart.length ? D.current()?.id : null;
    renderCart();
  }

  let returnFocus;
  function openOrder(trigger) {
    if (D.chat?.isOpen) D.chat.close();
    if (inline) {
      $("#order-title").focus();
      $("#order").scrollIntoView({ block: "start" });
    } else {
      if (sheet.open) return;
      // WebKit does not always focus a button tapped on a touch screen.
      returnFocus = trigger?.currentTarget || trigger || document.activeElement;
      if (!(returnFocus instanceof HTMLElement) || !returnFocus.offsetWidth || returnFocus === document.body) returnFocus = cartButton;
      returnFocus.focus({ preventScroll: true });
      sheet.showModal();
      sheet.scrollTop = 0;
      document.documentElement.classList.add("order-open");
    }
  }

  if (sheet) {
    cartButton.setAttribute("aria-haspopup", "dialog");
    $("#order-close").onclick = () => sheet.close();
    sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });
    sheet.addEventListener("close", () => {
      document.documentElement.classList.remove("order-open");
      returnFocus?.focus({ preventScroll: true });
      if (location.hash === "#order") history.replaceState(history.state, "", location.pathname + location.search);
    });
    window.addEventListener("hashchange", () => {
      if (location.hash === "#order") openOrder();
      else if (sheet.open) sheet.close();
    });
  }

  cartButton.onclick = openOrder;
  add.onclick = () => {
    if (inline) return;
    const p = D.current();
    if (p && !cart.includes(p.id)) toggle(p.id);
    else openOrder(add);
  };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-add],[data-remove],[data-order]");
    if (!el) return;
    e.preventDefault();
    if (el.dataset.add) toggle(el.dataset.add);
    else if (el.dataset.remove) {
      const index = cart.indexOf(el.dataset.remove);
      toggle(el.dataset.remove);
      const remaining = items.querySelectorAll("button,input");
      (remaining[index] || remaining[index - 1] || support).focus();
    } else openOrder(el);
  });
  items.addEventListener("input", (event) => {
    const box = event.target;
    if (box.checked) {
      toggle(box.value);
      items.querySelector(`[data-remove="${box.value}"]`).focus();
    } else {
      declined = box.value;
      renderMessage();
    }
  });
  for (const input of [biz, note, support]) input.addEventListener("input", saveDraft);
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("#preview").textContent);
      $("#copy-status").textContent = "Copied";
    } catch {
      getSelection().selectAllChildren($("#preview"));
      $("#copy-status").textContent = "Message selected. Use Copy.";
    }
  };

  // With accounts open, the order goes only to the client's account.
  // WhatsApp shows only where accounts are closed or not answering, because then it is the one way to order.
  const whatsapp = on => { send.hidden = $("#send-help").hidden = $("#order-message").hidden = !on; };
  if (D.account) whatsapp(false);
  D.account?.then(me => {
    if (!me) return whatsapp(true);
    if (me.seller) {
      const help = $("#send-help");
      help.hidden = false;
      help.textContent = "This is an agent seller account. Sign in with an agent buyer account to order.";
      return;
    }
    const button = document.createElement("button");
    button.type = "button"; button.className = "btn primary"; button.id = "send-order";
    button.textContent = me.name ? "Send order" : "Sign in to send order";
    send.before(button);
    const help = $("#send-help"), first = "You get the price and date in your account.";
    help.hidden = false;
    help.setAttribute("role", "status");
    help.textContent = first;
    button.onclick = async () => {
      const bots = selected();
      if (!bots.length) { help.textContent = "Add a bot to your order first."; return; }
      if (!me.name) {
        // Keep a bot that was only ticked on this page, so it is still here after sign-in.
        for (const id of bots) if (!cart.includes(id)) toggle(id);
        location.assign("/sign-in?next=/order/"); return;
      }
      button.disabled = true; button.textContent = "Sending"; help.textContent = first;
      let answer;
      try {
        const r = await fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bots, note: note.value, business: biz.value, support: support.checked }) });
        if (r.status === 401) { location.assign("/sign-in?next=/order/"); return; }
        answer = await r.json();
      } catch { answer = { error: "The connection dropped. Please try again." }; }
      if (answer.id) {
        try { localStorage.removeItem(key); sessionStorage.removeItem(draftKey); } catch {}
        location.assign(`/account/orders/${answer.id}?sent=1`); return;
      }
      help.textContent = answer.error; button.disabled = false; button.textContent = "Send order";
    };
  });

  Object.assign(D, { cart: () => cart.slice(), toggle, renderCart, openOrder });
  restoreDraft();
  renderCart();
  D.agents?.then(() => { late = []; cart = readCart(); renderCart(); });
  if (sheet && location.hash === "#order") openOrder();
  document.fonts.ready.then(renderAdd);
  window.addEventListener("resize", renderAdd);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) { cart = readCart(); restoreDraft(); renderCart(); }
  });
  window.addEventListener("storage", (e) => {
    if (e.key === key) { cart = readCart(); renderCart(); }
  });
})();
