/* Admission desk, classroom and accounts. The shelf uses each prop's last frame. */
(function () {
  const D = window.EZD;
  const at = (start, stop) => `data-at="${start}"${stop ? ` data-off="${stop}"` : ""}`;
  const note = (text, sent, time, stamp) => `<div class="tu-note${sent ? " tu-sent" : ""}" ${at(time)}>
    ${text}<span>${stamp}${sent ? D.icon("ticks") : ""}</span></div>`;
  const stage = (prop, notes, beats, end) => ({
    beats, end,
    html: `<div class="sc object-scene tu-scene" data-at="0"><span class="tu-sample">Sample data</span>
      <div class="tu-composition"><div class="tu-notes">${notes}</div>${prop}</div>
    </div>`
  });
  const swap = (a, b, time) => `<span class="tu-swap"><span ${at(0, time)}>${a}</span><span ${at(time)}>${b}</span></span>`;
  const field = (name, value, start) => `<div class="tu-field">
    <span>${name}</span><b ${at(start)}>${value}</b></div>`;
  const form = d => `<div class="tu-sheet tu-grain">
    <div class="tu-binding"></div>
    <div class="tu-form-title"><span>Admission enquiry</span><span>No. 021</span></div>
    ${field("Class", d.grade, 2750)}
    ${field("Subject", d.subject, 3550)}
    ${field("Batch", d.batch, 4650)}
    ${field("Call at", d.time, 8300)}
    <div class="tu-pencil" aria-hidden="true"><i></i><b></b></div>
  </div>`;
  const chalkRow = (day, time, seats) => `<div class="tu-row"><span>${day}</span><span>${time}</span><span>${seats}</span></div>`;
  const board = d => `<div class="tu-frame">
    <div class="tu-chalk tu-grain">
      <div class="tu-heading">Maths trials</div>
      ${chalkRow("Day", "Time", "Seats taken")}
      ${chalkRow("Mon", "4 pm", "8 / 8")}
      ${chalkRow(d.day, d.time, swap(`${d.seats - 1} / ${d.seats}`, `${d.seats} / ${d.seats}`, 7700))}
      ${chalkRow("Fri", "5 pm", "5 / 8")}
      <div class="tu-written" ${at(8050)}>Seat ${d.seats} booked!</div>
      <i class="tu-chalk-stick"></i><i class="tu-duster"></i>
    </div></div>`;
  const money = amount => "₹" + amount.toLocaleString("en-IN");
  const receipt = d => `<div class="tu-book">
    <div class="tu-receipt tu-grain">
      <div class="tu-serial">${swap("Fee notice", "Fee receipt", 7550)} <span>No. ${d.receipt}</span></div>
      <div class="tu-item"><span>Tuition · ${d.month}</span><strong>${money(d.amount)}</strong></div>
      <div class="tu-item"><span>Received</span>${swap("₹0", money(d.amount), 4350)}</div>
      <div class="tu-item"><span>Balance</span>${swap(money(d.amount), "₹0", 4350)}</div>
      <div class="tu-proof">${swap(`Due ${d.due}`, "Payment verified", 4350)}</div>
      <div class="tu-seal" ${at(7550)}>Paid</div>
    </div></div>`;
  Object.assign(D.scenes, {
    tuitionForm: d => stage(form(d), note(d.ask, false, 0, "3:10") + note(d.callback, false, 5900, "3:11"), [0, 2750, 8300], 12200),
    tuitionTrial: d => stage(board(d), note(d.offer, true, 0, "4:25") + note(d.reply, false, 4200, "4:26"), [0, 4200, 7700], 11800),
    tuitionFee: d => stage(receipt(d),
      note(`${d.month} tuition fees of ${money(d.amount)} are due on ${d.due}.`, true, 0, "9:30") +
      note("Payment received. Here’s your receipt.", true, 8250, "9:42"), [0, 4350, 7550], 12600)
  });
  Object.assign(D.cardArt, { tuitionForm: form, tuitionTrial: board, tuitionFee: receipt });
})();
