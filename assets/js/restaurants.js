/* The covers show the same floor, paperwork, photo and stamp card as the player. */
(() => {
  const D = window.EZD;
  const cash = n => "₹" + n.toLocaleString("en-IN");
  const show = (start, end) => `data-at="${start}"${end ? ` data-off="${end}"` : ""}`;
  const scene = (type, body, second, third, end = 12000) => ({
    html: `<div class="sc object-scene rs-stage rs-${type}" data-at="0">
      <span class="rs-sample">Sample data</span>${body}</div>`,
    beats: [0, second, third], end
  });
  const message = (text, bot = false, timing = "") =>
    `<div class="rs-msg${bot ? " rs-out" : ""}${timing ? " rv" : ""}" ${timing}>${text}${bot ? D.icon("ticks") : ""}</div>`;

  // Draw each chair against its own side of the table, with the back facing out.
  function table(number, x, y, seats, cover) {
    const long = seats === 6;
    const chairs = long ? [[-20,-33,0],[20,-33,0],[-20,33,180],[20,33,180],[-53,0,-90],[53,0,90]]
      : [[0,-33,0],[0,33,180],...(seats === 4 ? [[-33,0,-90],[33,0,90]] : [])];
    return `<g transform="translate(${x} ${y})" ${long && !cover ? 'data-at="7500"' : ""} class="${long ? "rs-six" : ""}">
      ${chairs.map(([cx, cy, angle]) => `<g transform="translate(${cx} ${cy}) rotate(${angle})">
        <rect x="-10" y="-7" width="20" height="12" rx="4"/><path fill="none" d="M-12 -4Q-12 -10 -7 -10H7Q12 -10 12 -4"/></g>`).join("")}
      ${long ? '<rect x="-43" y="-23" width="86" height="46" rx="6"/>' : '<circle r="23"/>'}
      <text y="7">${number}</text></g>`;
  }
  const plan = cover => `<svg class="rs-plan" viewBox="0 0 330 256" fill="#242422" stroke="#cfcec8" stroke-width="1.5" text-anchor="middle" aria-hidden="true">
    <path d="M124 250H5V6H325V250H184" stroke-width="6" fill="none"/>
    <path d="M124 250V194 M124 194A56 56 0 0 1 180 250" stroke="#898987" fill="none"/>
    <path d="M5 101V176 M325 100V189" stroke-width="8" stroke="#171716"/>
    <path d="M4 101V176M7 101V176 M323 100V189M326 100V189" stroke-width="1"/>
    <path d="M43 5H111 M208 5H279" stroke-width="7" stroke="#141414"/>
    <path d="M43 4H111 M43 7H111 M208 4H279 M208 7H279" stroke-width="1"/>
    ${table(1,67,67,4)}${table(2,163,67,2)}${table(3,253,67,4)}
    ${table(5,64,180,4)}${table(4,236,180,6,cover)}
  </svg>`;

  function quote(d) {
    const count = d.meals.reduce((n, [,qty]) => n + qty, 0);
    const subtotal = d.meals.reduce((n, [,qty,rate]) => n + qty * rate, 0);
    return `<div class="rs-paper rs-quote">
      <div class="rs-meta">Catering quote <span>${d.slot}</span></div>
      <div class="rs-head">${count} lunches</div>
      <div class="rs-place">${d.place}</div>
      <div class="rs-items">${d.meals.map(([type,qty,rate],i) =>
        `<div class="rv" data-at="${3200+i*1200}"><span>${type}</span><span>${qty} × ${cash(rate)}</span><b>${cash(qty*rate)}</b></div>`).join("")}</div>
      <div class="rs-cost rv" data-at="5750">Food total <b>${cash(subtotal)}</b></div>
      <div class="rs-approval rv" data-at="7650">For approval · Check date and delivery.</div>
    </div>`;
  }

  const photo = d => `<img class="rs-dish" src="/assets/img/${d.photo}.jpg" alt="" decoding="async">`;
  function bill(d) {
    const total = d.items.reduce((sum, [,qty,rate]) => sum + qty * rate, 0);
    return `<div class="rs-receipt"><div class="rs-paper rs-bill">
      <div class="rs-meta">Table 6 <span>9:35 pm</span></div>
      ${d.items.map(([name,qty,rate]) => `<div>${qty} × ${name}<span>${cash(rate*qty)}</span></div>`).join("")}
      <div class="rs-balance">Total <b>${cash(total)}</b></div>
      <strong class="rs-stamp" data-at="850">Paid</strong>
    </div></div>`;
  }
  const review = d => `<div class="rs-feedback rv" data-at="7550">
    <div class="rs-stars" aria-label="4 out of 5 stars">${[1,2,3,4,5].map(() => D.icon("star")).join("")}<span>Guest review</span></div>
    “${d.review}”
  </div>`;

  // Each imprint uses the same lino-cut chai cup. Only the last one is fresh ink.
  const cup = `<svg viewBox="0 0 60 60" fill="currentColor" aria-hidden="true">
    <circle cx="30" cy="30" r="28" fill="none" stroke="currentColor" stroke-width="3"/>
    <path d="M11 25H44Q42 38 34 41H21Q13 37 11 25M11 43H45L39 46H16Z"/>
    <path d="M42 28Q56 25 48 34Q45 37 39 36M22 22C17 15 26 17 22 11M29 22C23 15 33 16 29 9M36 22C30 16 39 16 36 12" stroke="currentColor" stroke-width="2.7" fill="none"/>
  </svg>`;
  function stamps(d) {
    return `<div class="rs-paper rs-club">
      <div class="rs-club-title">Lunch club</div>
      <div class="rs-imprints">${Array.from({length:d.total},(_,i) =>
        `<div>${i+1}<span ${i===d.total-1 ? 'data-at="8550"' : ''} style="rotate:${[-9,5,-3,8,-6,11][i]}deg">${cup}</span></div>`).join("")}
      </div>
      <div class="rs-reward">${d.reward} with lunch #${d.total}</div>
    </div>`;
  }

  Object.assign(D.cardArt, {
    floorplan: () => plan(true),
    lunchquote: d => quote(d),
    guestchat: d => `<div class="rs-thread">${message(photo(d))}${message("From noon.",true)}</div>`,
    mealreview: d => `<div class="rs-proof">${bill(d)}${review(d)}</div>`,
    lunchclub: d => stamps(d)
  });
  Object.assign(D.scenes, {
    floorplan: d => scene("booking", `<div class="rs-book">
      <div class="rs-change">${message(d.request,false,show(0,5650))}${message(d.reply,false,show(5650))}</div>
      ${plan(false)}
      <div class="rs-change">${message(d.offer,true,show(2900,7400))}${message(d.booking,true,show(7500))}</div>
    </div>`, 2900,7500),
    lunchquote: d => scene("catering", `<div class="rs-print">
      ${message(d.request)}${quote(d)}</div>`, 3200,7650),
    guestchat: d => scene("support", `<div class="rs-thread">${d.messages.map((text,i) =>
      message((i===0 ? photo(d) : "")+text,i%2===1,show([0,2950,5700,8450][i]))).join("")}</div>`, 2950,8450,13000),
    mealreview: d => scene("review", `<div class="rs-proof">
      ${bill(d)}
      <div class="rs-consent rv" data-at="1850">Guest opted in to a review request</div>
      <div class="rs-change">
        ${message(d.invite+' <u>Leave a review</u>',true,show(3550,7450))}
        ${review(d)}
      </div></div>`,3550,7550,12500),
    lunchclub: d => scene("regulars", `<div class="rs-return">
      <div class="rs-change rs-visit">
        <span class="rv" ${show(0,7700)}>Last visit · ${d.days} days ago</span>
        <span class="rv" ${show(7750)}>Today · Lunch paid</span>
      </div>
      ${stamps(d)}
      <div class="rs-change rs-reminder">
        <span class="rv" ${show(0,3200)}>Signed up for WhatsApp offers</span>
        ${message(d.offer,true,show(3300,8420))}
        <span class="rv" ${show(8550)}>Sixth stamp · Chai is on the house</span>
      </div>
    </div>`,3300,7750)
  });
})();
