(() => {
  const D = window.EZD;
  const photo = id => `<img src="/assets/img/flat-${id.toLowerCase()}.jpg" alt="" decoding="async">`;
  const scene = (kind, beats, end, messages, paper) => ({
    beats, end,
    html: `<div class="sc object-scene re-scene" data-at="0">
      <div class="re-conversation">
        ${messages.map(([from, text, sent], i) =>
          `<span class="re-message ${sent ? 're-sent' : ''}" data-at="${from}" ${messages[i+1] ? `data-off="${messages[i+1][0]}"` : ''}>${text}${sent ? D.icon('ticks') : ''}</span>`
        ).join('')}
        <span class="re-sample">Sample data</span>
      </div>
      <div class="re-desk re-${kind}">${paper}</div>
    </div>`
  });
  // Cards use the same paper pieces as the player, already filled in.
  const at = (time, card) => card ? 'class="on"' : `data-at="${time}"`;
  const prints = (d, card) => `<div class="re-photos" ${card ? '' : 'data-at="5650"'}>
    ${d.flats.map(([id, price], i) => `<div class="re-print re-paper">
      ${photo(id)}
      <div><span>Flat ${id}</span><b>₹${price} lakh</b>
        ${i || card ? '' : '<strong data-at="3500">Over budget</strong>'}
      </div>
    </div>`).join('')}
  </div>`;

  const enquiry = (d, card) => `<div class="re-form re-paper">
    <div class="re-proof">${photo('B')}Flat B</div>
    <div class="re-kicker">Agent copy</div><div class="re-title">Buyer enquiry</div>
    <dl>${d.answers.map(([field, value], i) => `<div><dt>${field}</dt><dd ${at([950, 4450, 5870, 7100][i], card)}>${value}</dd></div>`).join('')}</dl>
    <div class="re-stamp"><b ${at(8900, card)}>Call first</b></div>
  </div>`;

  // An approved extension changes the due date only. This isn't proof of payment.
  const rent = (d, card) => `<div class="re-bill re-paper">
    <div class="re-title">Rent receipt<span>June</span></div>
    <div class="re-kicker">${d.flat} · Payment pending</div>
    <div class="re-amount">${d.amount}</div>
    <div class="re-date"><span>Due on</span><s ${at(8050, card)}>${d.oldDate}</s><b ${at(8420, card)}>${d.newDate}</b></div>
    <div class="re-approval"><span ${at(7750, card)}>Extension approved by owner</span></div>
  </div>`;

  const book = (d, card) => `<div class="re-clipboard">
    <div class="re-log re-paper">
      <div class="re-title">Site visits</div>
      ${d.visits.map(([id, day, state], i) => `<div class="re-visit">
        ${photo(id)}<div><b>Flat ${id}</b><span>${day}</span></div>
        ${i !== 1 ? `<span>${state}</span>` : `<div class="re-status">
          ${card ? '' : `<span data-at="0" data-off="3500">${state}</span><span data-at="3500" data-off="7300">Sent</span>`}
          <b ${at(7300, card)}>Replied</b></div>`}
      </div>`).join('')}
      <div class="re-notify"><span ${at(8750, card)}>Reply sent to your agent</span></div>
    </div>
  </div>`;

  // A fictional local street plan, drawn in the page. No external map requests.
  const map = `<svg class="re-map" viewBox="0 0 600 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="600" height="440" fill="#e5e4dc"/>
    <path fill="#b6d1ad" d="M0 48L121 0l21 73L0 137zM456 67l144 29v154l-85-26 14-71-91-18zM0 353l140-35 35 122H0z"/>
    <path fill="#9dcbd5" d="M586 0Q537 63 574 101T591 180T534 266Q482 293 526 384L531 440H600V0Z"/>
    <g fill="none" stroke-linecap="round">
      <path stroke="#fafaf4" stroke-width="7" d="M0 180L180 118 306 117H600M176 440l-46-145-59-141M205 0l27 119-5 93M5 297l147-43M0 381l166-48 126 9 141 72M326 0l-37 207M305 117l-4 92M170 440l44-119M489 119l-20 104M-9 34l138 9M123 0l44 115L4 189M404 70l122 18M543 217l-104 137M505 270l-96-30M520 412l-83-86M123 268l43 57M389 30l-92 13M292 264l-22 75M0 411l122-39"/>
      <path stroke="#d0cfc8" stroke-width="22" d="M-10 268l201-68 169 11 250 64M463-20l-94 222-90 250M160-40l57 231"/>
      <path stroke="#fff" stroke-width="18" d="M-10 268l201-68 169 11 250 64M463-20l-94 222-90 250M160-40l57 231"/>
      <path stroke="#f8d994" stroke-width="10" d="M-10 268l201-68 169 11 250 64"/>
      <path stroke="#cdcac1" stroke-width="12" stroke-linecap="square" d="M33 203l23-8m27-9 49-17m-11-24 44-17m-8-39 12-5m98 48-2 21m-12 11-2 17m51 3 27 1m44-143-15 43m-31-16-3 19m105 44 27 10m-26 12 27 10m-25 7-9 22M310 377l9-26m-165-95 47-10m-24 27 34-11m26 2 21-5m164 115 47 25m-114-16 63 32m9-163 40 12m-109 67 10-28m-333 17 36-12"/>
    </g>
    <path fill="#b5b1a8" d="M308 134h62v35h-16v-21h-30v26h-16zM343 263l-18 49-43-18 7-18 23 10 10-30z"/>
    <g font-size="18" fill="#535950" text-anchor="middle">
      <text transform="translate(418 212) rotate(14)">Lake Road</text>
      <text transform="translate(236 92) rotate(74)">Park Lane</text>
    </g>
  </svg>`;
  const keys = (d, card) => `<div class="re-plan re-paper">
    ${map}
    <div class="re-pin"><span ${at(7400, card)}>${d.gate}</span></div>
    <div class="re-keys">
      <div class="re-brass"></div>
      <div class="re-tag re-paper"><span>${d.flat} · ${d.day}</span>
        <b ${at(4800, card)}>${d.time}</b>
        <strong ${at(7400, card)}>Booked</strong>
      </div>
      <div class="re-ring"></div>
    </div>
  </div>`;

  Object.assign(D.scenes, {
    flatPrints: d => scene('flats', [0, 3500, 7400], 11600, [[0, d.ask], [7400, d.reply, true]], prints(d)),
    buyerFile: d => scene('buyer', [0, 3800, 8900], 12600, [[0, d.ask], [3800, d.reply]], enquiry(d)),
    rentSlip: d => scene('rent', [0, 3300, 7750], 11900, [[0, d.ask, true], [3300, d.reply]], rent(d)),
    visitBook: d => scene('visits', [0, 3500, 7300], 11500, [[3500, d.ask, true], [7300, d.reply]], book(d)),
    siteKeys: d => scene('booking', [0, 4800, 7400], 11500, [[0, d.ask], [7400, d.reply, true]], keys(d))
  });
  const cover = art => d => `<div class="re-cover" aria-hidden="true">${art(d, true)}</div>`;
  Object.assign(D.cardArt, {
    flatPrints: cover(prints), buyerFile: cover(enquiry), rentSlip: cover(rent),
    visitBook: cover(book), siteKeys: cover(keys)
  });
})();
