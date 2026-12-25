/* The cover and the player share each clinic object. All times use the player clock. */
(function () {
  const D = window.EZD;
  const when = (at, off) => `data-at="${at}"${off ? ` data-off="${off}"` : ""}`;
  const mark = '<span class="care-cross"></span>';
  const ticks = '<svg class="care-read" viewBox="0 0 22 12"><path d="m1 6 4 4 9-9M9 8l2 2 9-9"/></svg>';
  const row = (s, out, at, time, off) => `<div class="care-msg${out ? " care-out" : ""}" ${when(at, off)}>
    ${s}<span>${time}${out ? ticks : ""}</span></div>`;
  const pair = (d, at, reply, clock) => row(d.offer, true, at, clock) + row(d.reply, false, reply, clock);
  const scene = (context, html, beat, finish, end = 12300) => ({
    beats: [0, beat, finish], end,
    html: `<div class="sc object-scene care care-${context}" data-at="0">
      <span class="care-sample">Sample data</span>${html}</div>`
  });
  const board = (object, messages, at = 0) => `<div class="care-board" ${when(at)}>
    <div class="care-notes">${messages}</div>${object}</div>`;
  const paper = body => `<div class="care-paper">${body}</div>`;
  const phone = d => `<div class="care-phone" ${when(0, 4150)}>
    <div class="care-receiver"></div>
    <div class="care-avatar">${D.icon("phone")}<i ${when(0, 2050)}></i></div>
    <div class="care-caller">Caller ${d.caller}</div>
    <div class="care-swap"><span ${when(0, 2050)}>Ringing…</span><b ${when(2050)}>Missed call</b></div>
    <div class="care-keys care-swap">
      <span ${when(0, 2050)}>${D.icon("phone")}${D.icon("phone")}</span>
      <span ${when(2150)}><b>1</b> Pressed 1 for WhatsApp</span>
    </div></div>`;
  const log = d => paper(`<div class="care-log">
    <div class="care-head">${mark} Clinic diary <span>Today</span></div>
    <div>5:00 pm <b>Caller 06</b></div>
    <div>${d.slot} <span class="care-swap">
      <span ${when(0, 8000)}>Available</span><b class="care-red" ${when(8000)}>Caller ${d.caller} ${D.icon("check")}</b></span></div>
    <div>5:30 pm <b>Caller 08</b></div></div>`);
  const appointment = d => paper(`<div class="care-card">
    <div class="care-calendar">${mark}<b>${d.day}</b>${d.month}</div>
    <div class="care-details"><div>Clinic appointment</div>
      <div class="care-swap"><span ${when(0, 8250)}>${d.before}</span>
        <b class="care-red" ${when(8250)}>${d.after}</b></div>
      <div class="care-swap"><span ${when(0, 8250)}>Reminder at 9 am</span><span ${when(8250)}>Reminder at ${d.reminder}</span></div>
    </div></div>`);
  const diary = d => paper(`<div class="care-diary">
    <div class="care-rings">${"<i></i>".repeat(9)}</div>
    <div class="care-head">${mark} Reception <span>Today</span></div>
    <div>3:30 pm <span class="care-script">A M</span></div>
    <div>4:00 pm <span class="care-script">${d.old}<i ${when(1100)}></i></span>
      <span class="care-script care-red" ${when(8250)}>${d.next}</span></div>
    <div>4:30 pm <span class="care-script">T J</span></div>
    <div class="care-swap"><span ${when(0, 8250)}>Next in line · ${d.next}</span>
      <b ${when(8250)}>${D.icon("check")} Reception approved</b></div>
  </div>`);
  const desk = d => `<div class="care-thread">
    <div class="care-contact">${mark} Clinic desk ${D.icon("phone")}</div>
    ${row(d.ask, false, 0, "9:16") + row(d.hours, true, 2700, "9:16") +
      row(d.question, false, 5150, "9:17") + row(d.answer, true, 7750, "9:17")}
    <div class="care-handoff" ${when(9500)}>${D.icon("phone")} Callback sent to staff</div>
  </div>`;
  const plan = d => `<div class="care-clipboard">${paper(`<div class="care-plan">
    <div class="care-clip"></div><div class="care-head">${mark} Treatment plan</div>
    <div><b>01</b>14 May<span>Done</span></div>
    <div class="care-next"><b>02</b><span class="care-swap"><span ${when(0, 7750)}>Visit due</span><span ${when(7750)}>${d.date}<br>${d.time}</span></span>
      <span class="care-stamp" ${when(7750)}>Booked</span></div>
    <div><b>03</b>28 May<span>Planned</span></div>
  </div>`)}</div>`;

  Object.assign(D.scenes, {
    clinicCall: d => scene("call", phone(d) + board(log(d), pair(d, 4250, 6450, "4:10"), 4250), 4250, 8000),
    clinicCard: d => scene("visit", board(appointment(d), `<div class="care-swap">
      ${row(d.request, false, 0, "9:15", 3350)}
      <div>${pair(d, 3350, 5900, "9:16")}</div></div>`), 3350, 8250),
    clinicDiary: d => scene("wait", board(diary(d), `<div class="care-swap">
      <div class="care-cancel" ${when(0, 3200)}>4 pm cancelled</div>
      <div>${pair(d, 3200, 5650, "12:20")}</div></div>`), 3200, 8250),
    clinicDesk: d => scene("chat", desk(d), 2700, 7750, 13200),
    clinicPlan: d => scene("follow", board(plan(d), pair(d, 0, 4100, "9:30")), 4100, 7750)
  });
  Object.assign(D.cardArt, {
    clinicCall: phone, clinicCard: appointment, clinicDiary: diary, clinicDesk: desk, clinicPlan: plan
  });
})();
