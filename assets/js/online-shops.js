/* Shop demos share the player's seekable timeline. Cards use the same products. */
(() => {
  const D = window.EZD;
  const photo = file => `<img src="/assets/img/${file.includes(".") ? file : file + ".webp"}" alt="" decoding="async">`;
  const at = (t, end) => `data-at="${t}"${end ? ` data-off="${end}"` : ""}`;
  const scene = (name, beats, html, end = 12400) => ({
    beats: [0, ...beats], end,
    html: `<div class="sc object-scene shop-story ${name}" data-at="0"><div class="story-body">${html}</div><span class="story-sample">Sample data</span></div>`
  });
  const change = entries => `<div class="shop-lines">${entries.map(([t, msg], i) =>
    `<div class="shop-line" ${at(t, entries[i+1]?.[0])}>${msg}</div>`).join("")}</div>`;
  const socialActions = '<svg class="social-actions" viewBox="0 0 96 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" aria-hidden="true"><path d="M12 21C-7 8 6-2 12 7c6-9 19 1 0 14Z M35 17a9 9 0 1 1 4 3l-6 1z M65 4l23-1-7 18-5-9zM76 12l12-9"/></svg>';
  const sneaker = (card=false) => `<div class="cart-photo">${photo("shoe")}<span ${card ? "" : at(0,9670)}>1 left in your cart</span>${card ? "" : `<span ${at(9670)}>Paid</span>`}</div>`;
  const priceTag = d => `<div class="swing-tag"><small>${d.item}</small><s>${d.offer}</s><strong>${d.limit}</strong></div>`;
  const line = d => `<div class="seam"><span>${d.chest[d.usual]} cm</span><span>${d.chest[d.suggested]} cm</span></div>`;
  const grid = (d, still) => `<div class="post-mosaic">${d.posts.map(([day,file],i) =>
    `<div ${still ? "" : at(620 + 850 * i)}>${photo(file)}<span>${day}</span></div>`).join("")}</div>`;
  const study = (shots, still) => shots.map((label,i) =>
    `<figure class="look-${i}" ${still ? "" : at(1650 + 1680*i)}>${photo("hoodie-cut")}<figcaption>${label}</figcaption></figure>`).join("");
  const label = (d, card=false) => `<div class="address-label">
    <div>Cash on delivery</div><b>${d.item}</b>
    <span ${card ? "hidden" : at(0,5000)}>Qty 2 · ₹${(d.price*2).toLocaleString("en-IN")}<br>Flat 204</span>
    <span ${card ? "" : at(5000)}>Qty 1 · ₹${d.price.toLocaleString("en-IN")}<br>Flat 304</span>
    ${d.address}<strong ${card ? "" : at(8900)}>Confirmed</strong>
  </div>`;
  const listing = (d,card=false) => `<div class="live-listing">
    <div class="kurta-photo">${photo("kurta-cut")}</div>
    <div><b ${card?"":at(3200)}>${d.title}</b>
      <ul>${d.points.map((x,i)=>`<li ${card?"":at(4800+i*900)}>${x}</li>`).join("")}</ul>
      <strong ${card?"":at(9410)}>${D.icon("check")}Listed</strong>
    </div></div>`;
  const bubble = (text, own=false) => {
    const message = own ? text.replace(/\S+$/, word =>
      `<span class="read-status">${word}${D.icon("ticks")}</span>`) : text;
    return `<span class="sell-text${own?" reply":""}">${message}</span>`;
  };

  // Each frame keeps the last two messages. Sharing a grid cell reserves the
  // tallest exchange so the product stays still when a new reply arrives.
  const conversation = entries => {
    const recent = [];
    return `<div class="shop-dialog">${entries.map(([t, text, sender, note], i) => {
      if (sender) recent.push(bubble(text, sender === "shop"));
      return `<div class="dialog-step" ${at(t, entries[i+1]?.[0])}>
        ${recent.slice(-2).join("")}
        ${sender ? note || "" : text}
      </div>`;
    }).join("")}</div>`;
  };

  Object.assign(D.scenes, {
    shopChat(d) {
      return scene("sales-talk", [3120, 9500], `
        <div class="shop-thread">
          <div class="shop-thread-head">Your shop <small>11:40 pm</small></div>
          <div class="page-turn" ${at(0,6100)}>
            ${bubble(d.question)}
            <div class="media-reply rv" ${at(1560)}>${photo("hoodie-shop")}${bubble(d.reply,true)}</div>
          </div>
          <div class="page-turn" ${at(6100)}>
            <div class="bundle-photo">${photo("hoodie-cut")}${photo("sweats-cut")}</div>
            ${bubble(d.offer,true)}<div class="rv" ${at(8340)}>${bubble(d.answer)}</div>
            <div class="rv sale-final" ${at(10300)}>${D.icon("check")}${d.saved}</div>
          </div>
        </div>`,13700);
    },
    directSale(d) {
      return scene("social-order", [3320,8220], `
        <div class="insta-photo">${photo(d.photo)}${socialActions}<span>${d.post}</span></div>
        ${conversation([
          [0,"New post"], [1200,"price?","buyer","Comment"],
          [3320,d.price+". What size do you wear?","shop","Direct message"],
          [5380,"M, please.","buyer"], [6870,"Size M is in stock. Confirm?","shop"],
          [8220,"Yes, order it.","buyer"], [9870,`<b>Order confirmed · Size ${d.size} · ${d.price}</b>`]
        ])}`);
    },
    launchAlert(d) {
      return scene("camo-launch", [3300,7150], `
        <div class="launch-photo">${photo(d.photo)}
          <div class="launch-stock">In stock <b ${at(0,9600)}>${d.stock}</b><b ${at(9600)}>${d.stock-1}</b></div>
        </div>
        <div class="launch-phone">
          <b>${d.time} · WhatsApp</b>
          ${conversation([
            [0,"You signed up for the camo drop."], [3300,"The camo zip-up just dropped.","shop"],
            [5450,"M please","buyer"], [7150,"Confirm one size M?","shop"],
            [8660,"Yes, confirm.","buyer"], [9600,"<b>Order saved · One camo zip-up · M</b>"]
          ])}
        </div>`);
    },
    measure(d) {
      return scene("find-fit", [2980,7840], `
        <div class="size-study">${photo(d.photo)}<div class="measure-band" ${at(4850)}>${line(d)}</div></div>
        ${change([[0,"Usually <b>M</b>"],[2980,"Usually M · Loose fit"],[4850,"<b>Try L for a loose fit.</b>Garment chest 118 cm"],[7840,'<b>Size L · 118 cm</b><span class="buy-tap">Add L to cart</span>'],[9720,"<b>Size L added to cart</b>Loose fit · 118 cm chest"]])}`);
    },
    basket(d) {
      return scene("recover-bag", [3200,7620], `${sneaker()}
        ${conversation([
          [0,`<b>${d.item} · Size ${d.size} · ${d.price}</b>`],
          [3200,"Your sneakers are still in your bag.","shop"],
          [5600,"Can I swap the size?","buyer"], [7620,"Yes, within 7 days.","shop"],
          [8900,`<span class="buy-tap">Pay ${d.price}</span>`],
          [9670,`<b>Payment received · ${d.item} · ${d.price}</b>`]
        ])}`);
    },
    bargain(d) {
      return scene("bag-offer", [3500,8050], `<div class="offer-photo" ${at(3500)}>${photo("bag")}${priceTag(d)}</div>
        ${conversation([
          [0,"Two bags for ₹2,000?","buyer"], [3500,"₹2,200 for both, delivered.","shop"],
          [6110,"How about ₹2,150?","buyer"], [8050,"₹2,200 is the lowest.","shop"],
          [9710,"Deal. Send both!","buyer"], [10900,"<b>Offer accepted · ₹2,200</b>"]
        ])}`,13400);
    },
    studio(d) {
      return scene("photo-study", [1650,8720], `
        <div class="original-shot" ${at(0,1650)}>${photo("hoodie-shop")}</div>
        <div class="studio-grid" ${at(8720)}>${study(d.shots,false)}</div>`);
    },
    feed(d) {
      return scene("shop-social", [3500,8670], `<div class="post-screen"><b>This week's posts</b>${grid(d,false)}</div>
        ${change([[0,"Six product photos"],[3500,"A post for each day"],[5800,d.caption],[8670,'<span class="buy-tap">Approve week</span>'],[9850,"<b>6 posts scheduled</b>Monday to Saturday"]])}`);
    },
    catalogue(d) {
      return scene("shop-product",[3200,8200],`${listing(d)}
        ${change([[0,d.input],[3200,"Product title"],[4820,"Fabric, sizes and care"],[8200,'<span class="buy-tap">Approve and list</span>'],[9410,"Listing published"]])}`);
    },
    parcel(d) {
      return scene("cod-parcel",[3280,7970],`<div class="cardboard">${label(d)}</div>
        ${conversation([
          [0,"Check the quantity and address.","shop"], [3280,"Just one. Flat 304, please.","buyer"],
          [5200,"One bag to Flat 304 for ₹1,100?","shop"], [7970,"Yes, send it.","buyer"],
          [8900,"<b>Ready to pack</b>"]
        ])}`);
    },
    exchange(d) {
      return scene("switch-size",[3300,7340],`
        <div class="change-tag">${photo("kurta-cut")}<div class="swing-tag" ${at(5740)}><small>Size</small><b>${d.from}</b><b>${d.to}</b></div></div>
        ${conversation([
          [0,"I need a larger size.","buyer"], [3300,"Day 3 of 7 · Tag attached"],
          [5740,"Size L is available.","shop"], [7340,"Pickup tomorrow, 10 am to 1 pm?","shop"],
          [9000,"Yes, please.","buyer"], [10100,`<b>Pickup booked · ${d.pickup}</b>`]
        ])}`,13000);
    }
  });
  Object.assign(D.cardArt, {
    shopChat: () => `<div class="preview-chat">${photo("hoodie-shop")}${bubble("In L?")}</div>`,
    directSale: d => `${photo(d.photo)}${socialActions}<span class="comment-sample">price?</span>`,
    launchAlert: d => `${photo(d.photo)}<span class="comment-sample">Live · 7 pm</span>`,
    measure: d => `<div class="size-study">${photo(d.photo)}<div class="measure-band on">${line(d)}</div></div>`,
    basket: () => sneaker(true),
    bargain: d => `${photo("bag")}${priceTag(d)}`,
    studio: d => `<div class="studio-grid on">${study(d.shots,true)}</div>`,
    feed: d => grid(d,true),
    catalogue: d => listing({ ...d, title: "Red cotton kurta" },true),
    parcel: d => `<div class="cardboard">${label(d,true)}</div>`,
    exchange: d => `${photo("kurta-cut")}<div class="swing-tag"><small>Size</small><b>${d.to}</b></div>`
  });
})();
