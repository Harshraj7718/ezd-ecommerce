(() => {
  const D = window.EZD;
  const at = (start, end) => `data-at="${start}"${end ? ` data-off="${end}"` : ""}`;
  const note = (content, start, end, sent = false) =>
    `<div class="sg-msg rv${sent ? " sg-sent" : ""}" ${at(start,end)}>${content}${sent ? D.icon("ticks") : ""}</div>`;
  const scene = (type, body, beats, end = 12000) => ({
    html: `<div class="sc object-scene sg-stage sg-${type}" data-at="0">
      <span class="sg-sample">Sample data</span><div class="sg-set">${body}</div></div>`, beats, end
  });

  // A salon day book with wire binding and one editable line. The old entry
  // is crossed out before the next client accepts the slot.
  const daySheet = d => `<div class="sg-sheet sg-stock">
    <div class="sg-loops">${"<i></i>".repeat(11)}</div>
    <div class="sg-day">Salon diary <span>Chair ${d.chair}</span></div>
    <div class="sg-date">${d.date}</div>
    <div class="sg-hour">3 pm <span>Blow-dry</span></div>
    <div class="sg-hour sg-slot">4 pm
      <div class="sg-entry">
        <span class="sg-old" ${at(950)}>${d.old}</span>
        <b class="sg-new" ${at(7550)}>${d.service}</b>
      </div>
    </div>
    <div class="sg-hour">5 pm <span>Beard trim</span></div>
    <div class="sg-hour">6 pm <span>Root touch-up</span></div>
  </div>`;

  // The date strip advances only after the payment confirmation.
  const gymPass = d => `<div class="sg-pass">
    <div class="sg-slot-hole"></div>
    <svg class="sg-weight" viewBox="-100 -100 200 200" aria-hidden="true">
      <circle r="95" stroke-width="5"/><circle r="85"/><circle r="25" stroke-width="5"/><circle r="14"/>
      ${[0,120,240].map(a => `<path transform="rotate(${a})" d="M-26 -55Q0 -69 26 -55" stroke-width="18" stroke-linecap="round"/>`).join("")}
      <text y="58" text-anchor="middle">20</text>
    </svg>
    <div class="sg-member">Gym <span>Monthly pass</span></div>
    <div class="sg-number">Member ${d.number}</div>
    <div class="sg-limit">Valid until <div class="sg-roller" data-at="8380">
      <span>${d.expires}</span><span>${d.renewed}</span></div>
    </div>
  </div>`;

  // The printed salon offer unfolds from the last visit. The dates describe
  // when the discount is valid, not a booked appointment.
  function visit(d) {
    const amount = d.price * (100 - d.discount) / 100;
    return `<div class="sg-fold" data-at="4090">
      <div class="sg-visit sg-stock">
        <div class="sg-last">Last visit <span>${d.interval}</span></div>
        <div class="sg-visit-line">${d.service} · ${d.last}</div>
        <svg class="sg-shears" viewBox="0 0 124 70" aria-hidden="true">
          <g fill="none" stroke="currentColor" stroke-width="3.5">
            <ellipse cx="20" cy="21" rx="12" ry="10" transform="rotate(18 20 21)"/>
            <ellipse cx="23" cy="51" rx="12" ry="10" transform="rotate(-30 23 51)"/>
            <path d="M10 54Q8 59 2 63M32 44L59 32M31 25L58 34"/>
          </g>
          <path d="M51 33L117 9Q104 24 59 37ZM53 30L117 56Q94 55 54 36Z" fill="currentColor"/>
          <circle cx="58" cy="33" r="4.2" stroke="currentColor" stroke-width="2.5" fill="#f0dfce"/>
        </svg>
      </div>
      <div class="sg-insert sg-stock">
        <div class="sg-saving">${d.discount}% off</div>
        <div class="sg-pricing">Your next trim <span><s>₹${d.price}</s> <b>₹${amount}</b></span></div>
        <div class="sg-valid">Valid ${d.visit}</div>
      </div>
    </div>`;
  }

  Object.assign(D.cardArt, { salonday: daySheet, gympass: gymPass, salonvisit: visit });
  Object.assign(D.scenes, {
    salonday: d => scene("diary", `${daySheet(d)}
      <div class="sg-status">
        <div class="sg-line rv" ${at(980,3000)}>4 pm appointment cancelled</div>
        ${note(d.offer,3100,5450,true)}
        ${note(d.reply,5600,8300)}
        ${note("Booked for 4 pm. See you then!",8450,null,true)}
      </div>`, [0,3100,7550]),
    gympass: d => scene("gym", `${gymPass(d)}
      <div class="sg-status">
        ${note(d.request,0,3130)}
        ${note(`<u>${d.link}</u>`,3250,7340,true)}
        <div class="sg-line rv" ${at(7450)}>Payment received</div>
      </div>`,[0,3250,7450]),
    salonvisit: d => scene("offer", `${visit(d)}
      <div class="sg-status">
        <div class="sg-line rv" ${at(0,2900)}>Time for a trim</div>
        <div class="sg-line rv" ${at(3050,7350)}>Client opted in to salon offers</div>
        ${note('Ready for a trim? <u>Pick a time</u>',7500,null,true)}
      </div>`,[0,3050,7500])
  });
})();
