/* Demo player.
   Every scene is plain HTML whose parts carry a time in ms:
     data-at / data-off   switch the part on and off
     data-busy            the part shows as "working" from this time until data-at
     data-from / data-dur a value that runs over time (typing, counting, progress)
   One clock draws the scene for any moment, so play, pause, chapters, replay
   and reduced motion all use the same code. */
(function () {
  const D = window.EZD;
  const icon = (n, cls) => `<svg class="i ${cls || ""}" viewBox="0 0 24 24" aria-hidden="true">${D.icons[n] || ""}</svg>`;
  D.icon = icon;
  const at = (t) => `data-at="${Math.round(t)}"`;

  /* ---------- product photos (sources: assets/img/CREDITS.md) ---------- */
  const pic = (file) => `<img class="ph ph-${file}" src="/assets/img/${file}.webp" alt="" decoding="async">`;
  const goods = { hoodie: ["Grey zip hoodie", "Size L, ₹2,499", "hoodie-shop"], kurta: ["Red kurta", "Size M, ₹899", "kurta-shop"], shoe: ["White sneakers", "Size 6, ₹1,499", "shoe"], bag: ["Red handbag", "2 pieces, ₹2,200", "bag"] };

  /* ---------- shared pieces ---------- */
  // Small live label in the window header: working, working, done
  const status = (list) => `<span class="st">${list.map(([t, text], i) => {
    const end = i === list.length - 1;
    return `<span class="${end ? "ok" : ""}" ${at(t)} ${end ? "" : `data-off="${list[i + 1][0]}"`}>${end ? icon("check") : `<i class="spin"></i>`}${text}</span>`;
  }).join("")}</span>`;
  const win = (cls, title, st, body) => `<div class="sc win ${cls}" data-at="80"><header class="win-h"><b>${title}</b>${st}</header><div class="win-b">${body}</div></div>`;
  const mark = `<span class="mark"><i class="spin"></i>${icon("check")}</span>`;

  const rupees = value => "₹" + value.toLocaleString("en-IN");
  const sample = '<span class="shop-sample">Sample data</span>';
  // These controls illustrate a shopper's choice. They never touch the store's bot order.
  const cartChoice = (label, confirmation, when) => `<div class="shop-choice" ${at(when)}>
    <span>${icon("cart")}${label}</span><span>${icon("check")}${confirmation}</span>
    <i ${at(when - 380)} data-off="${when + 350}"></i>
  </div>`;

  // Use the same goods and receipt on the shelf and in the player.
  const clothes = (items, times) => items.map(([, , file], i) =>
    `<span class="piece piece-${i}" ${times ? at(times[i]) : ""}>${pic(file)}${i === 2 ? pic(file) : ""}</span>`).join("");
  const dish = d => `<img src="/assets/img/${d.photo}.jpg" alt="" decoding="async">`;
  const ticket = d => `<div class="kitchen-slip">
    <div class="slip-top"><b>Delivery</b><span>${d.time}</span></div>
    <div class="slip-items">${d.items.map(([count, name, prep]) =>
      `<div><b>${count} x ${name}</b>${prep ? `<span>${prep}</span>` : ""}</div>`).join("")}</div>
    <div class="slip-address">${d.address.join("<br>")}</div>
    <div class="slip-total"><span>Total</span><b>${rupees(d.total)}</b></div>
  </div>`;

  D.cardArt = {
    outfit: d => `<span class="flat-lay">${clothes(d.items)}</span>`,
    kitchen: d => `<div class="plated">${dish(d)}<div class="stub">${ticket(d)}</div></div>`
  };

  /* ---------- scenes: each returns {html, beats, end} ---------- */
  const scenes = {
    outfit(d) {
      const arrive = [180, 3650, 5570], review = 7100, add = 9400;
      let total = 0;
      const runningTotal = d.items.map(([, price], i) => {
        total += price;
        const next = arrive[i + 1];
        return `<span ${at(arrive[i] + 550)} ${next ? `data-off="${next + 550}"` : ""}>${rupees(total)}</span>`;
      }).join("");
      const prices = d.items.map(([name, price], i) =>
        `<li ${at(arrive[i] + 400)}><span>${name}</span><b>${rupees(price)}</b></li>`).join("");
      return {
        beats: [0, 3200, 8200], end: 12100,
        html: `<div class="sc sc-selling object-scene sc-outfit" ${at(0)}>
          <div class="outfit-question">
            <div class="shopper rv" ${at(1100)}><span data-type="${d.question}" data-from="1200" data-dur="1540"></span></div>
            ${sample}
          </div>
          <div class="outfit-rack" ${at(3050)}>
            <div class="outfit-look">${clothes(d.items, arrive)}</div>
            <ol class="outfit-prices">${prices}</ol>
          </div>
          <div class="shop-outcome rv" ${at(730)}>
            <div class="fit-total"><span><span ${at(0)} data-off="${arrive[2] + 550}">Subtotal</span><span ${at(arrive[2] + 550)}>Full fit</span></span> <strong>${runningTotal}</strong></div>
            <div class="rv" ${at(review)}>${cartChoice("Add all 3", "3 items added to cart", add)}</div>
          </div>
        </div>`
      };
    },

    kitchen(d) {
      const confirm = 4070, print = 5440, tear = 9520, serve = 10250;
      const messages = d.messages.map((msg, i) => `
        <div class="dinner-text rv" ${at([160, 2030, confirm][i])}>${msg}${i === 1 ? icon("ticks") : ""}</div>`).join("");
      return {
        beats: [0, 2030, print], end: 13800,
        html: `<div class="sc object-scene sc-kitchen" ${at(0)}>
          ${sample}
          <div class="dinner-chat rv" ${at(0)} data-off="${print - 500}">${messages}</div>
          <div class="dinner-set" ${at(serve)}>
            <div class="dish-photo">${dish(d)}</div>
            <div class="slip-holder" ${at(tear)}>
              <div class="print-slot rv" ${at(print - 300)} data-off="${tear + 160}"></div>
              <div class="paper-feed" data-prog="linear" data-from="${print}" data-dur="3020">${ticket(d)}</div>
            </div>
          </div>
        </div>`
      };
    },

    drops(d) {
      const live = 3300, reply = 6600, confirm = 9150, saved = 9950;
      const shoppers = [1, 2, 3, 4].map((n, i) => `
        <li ${at(live + 490 + 590 * i)}>
          <div class="rv" ${at(740 + 440 * i)}>
            <span>Shopper 0${n}</span>
            <span class="alert-state"><span>Ready</span><b>${icon("ticks")}Sent</b></span>
          </div>
        </li>`).join("");
      return {
        beats: [0, live, reply], end: 12600,
        html: win("sc-selling sc-alerts", "Drop alerts", sample, `
          <div class="alert-panel">
            <div class="alert-product rv" ${at(160)}>
              <div class="alert-clock" ${at(live)}><span>Drops ${d.time}</span><b>${d.time} · Live</b></div>
              <div class="alert-photo">${pic(d.photo)}</div>
              <div class="alert-stock">In stock <b ${at(0)} data-off="${saved}">${d.stock}</b><b ${at(saved)}>${d.stock - 1}</b></div>
            </div>
            <div class="alert-signups">
              <b>WhatsApp opt-ins</b>
              <ol>${shoppers}</ol>
            </div>
          </div>
          <div class="shop-outcome">
            <div class="shopper rv" ${at(reply)}>${icon("chat")}<span data-type="${d.size} please" data-from="${reply}" data-dur="730"></span></div>
            <div class="rv" ${at(7770)}>
              <div class="shop-choice" ${at(confirm)}>
                <span>Confirm size ${d.size}</span>
                <span>${icon("check")}<b ${at(confirm)} data-off="${saved}">Confirmed</b><b ${at(saved)}>Order saved</b></span>
                <i ${at(confirm - 380)} data-off="${confirm + 350}"></i>
              </div>
            </div>
          </div>`)
      };
    },

    sizing(d) {
      const pickFit = 3500, recommend = 5550, add = 9600;
      const rows = Object.entries(d.chest).map(([size, cm]) => `
        <li ${size === d.suggested ? at(recommend) : ""}>
          <b>${size}</b>${icon("check")}<span>${cm} cm</span>
        </li>`).join("");
      return {
        beats: [0, pickFit, 7700], end: 12300,
        html: win("sc-selling sc-sizing", "Size finder", sample, `
          <div class="size-prefs">
            <span ${at(1380)}>${icon("check")}Usually ${d.usual}</span>
            <span ${at(pickFit)}>${icon("check")}${d.fit}</span>
          </div>
          <div class="size-panel">
            <div class="size-photo rv" ${at(180)}>${pic(d.photo)}</div>
            <div class="size-chart">
              <b>Garment chest</b>
              <ol>${rows}</ol>
            </div>
          </div>
          <div class="shop-outcome">
            <div class="size-advice rv" ${at(recommend + 570)}>
              <b>Try ${d.suggested} for a ${d.fit.toLowerCase()}.</b>
              <span>Chest ${d.chest[d.suggested]} cm</span>
            </div>
            <div class="rv" ${at(7700)}>${cartChoice(`Add ${d.suggested} to cart`, "Added to cart", add)}</div>
          </div>`)
      };
    },

    chat(d) {
      let t = 900, [h, m] = d.clock || [6, 12];
      const out = [], times = [];
      d.msgs.forEach(([who, text, item], i) => {
        const time = `${h}:${String(m).padStart(2, "0")} pm`;
        if (who === "c") m += 1;
        if (who === "a") {
          out.push(`<div class="m a" data-at="${t}" data-off="${t + 1150}"><div class="in"><div class="typing"><b></b><b></b><b></b></div></div></div>`);
          t += 1150;
        }
        times.push(t);
        const card = item ? `<span class="good"><span>${pic(goods[item][2])}</span><span><b>${goods[item][0]}</b><small>${goods[item][1]}</small></span></span>` : "";
        out.push(`<div class="m ${who}" ${at(t)}><div class="in">${who === "n" ? `<div class="note">${text}</div>`
          : `<div class="bub">${card}${text}<small>${time}${who === "a" ? icon("ticks") : ""}</small></div>`}</div></div>`);
        t += i === d.msgs.length - 1 ? 0 : 1150 + Math.min(text.length * 13, 850);
      });
      const last = times[times.length - 1], span = d.acts[d.acts.length - 1][0];
      const acts = d.acts.map(([a, s]) => {
        const done = Math.round((a / span) * last);
        return `<li ${at(done)} data-busy="${done - 800}">${mark}<span>${s}</span></li>`;
      }).join("");
      return {
        beats: [0, times[1] - 1150, last], end: last + 1700,
        html: `<div class="sc sc-chat" data-at="80">
          <div class="phone"><div class="phone-top"><span class="ava">${D.logoMark}</span><span><b>${d.title}</b><small>${d.sub}</small></span></div><div class="thread">${out.join("")}</div></div>
          <div class="win log"><header class="win-h"><b>What the AI did</b></header><ol style="--n:${d.acts.length}">${acts}</ol></div></div>`
      };
    },

    photo() {
      const looks = [["Studio", "studio", 3300], ["Street", "street", 4900], ["Drop day", "drop", 6500], ["Close-up", "close", 8100]];
      const look = (k) => `<span class="look hood ${k}"><span class="item-pic">${pic("hoodie-cut")}</span></span>`;
      return {
        beats: [0, 1500, 8600], end: 10600,
        html: win("sc-photo", "Photo studio", status([[0, "Photo received"], [1500, "Removing background"], [3300, "Setting light and scene"], [8900, "4 pictures ready"]]), `
          <div class="canvas"><span class="look hood rawshot"><span class="item-pic">${pic("hoodie-shop")}</span></span>
            <span class="wipe" data-prog data-from="1600" data-dur="1400">${look("cut")}<i></i></span>
            ${looks.map(([n, k, t]) => `<span class="layer" ${at(t)}>${look(k)}</span>`).join("")}
            <span class="tag" data-at="300" data-off="1500">Phone photo</span>${looks.map(([n, k, t], i) => `<span class="tag" ${at(t + 150)} ${looks[i + 1] ? `data-off="${looks[i + 1][2]}"` : ""}>${n}</span>`).join("")}</div>
          <div class="strip">${looks.map(([n, k, t]) => `<figure ${at(t + 500)} data-busy="${t - 500}"><span class="slot"><i class="spin"></i>${look(k)}</span><figcaption>${n}</figcaption></figure>`).join("")}</div>`)
      };
    },

    reel(d) {
      const start = [2600, 5000, 7400], fin = 9600;
      const cap = d.lines.map(([, text], i) => {
        const w = text.split(" ");
        return `<p data-at="${start[i]}" data-off="${start[i + 1] || 99999}">${w.map((x, n) => `<span ${at(start[i] + 150 + n * 260)}>${x}</span>`).join(" ")}</p>`;
      }).join("");
      const wave = Array.from({ length: 64 }, (_, i) => `<i style="height:${22 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * .43)) * 78}%"></i>`).join("");
      return {
        beats: [0, 1000, 9600], end: 12200,
        html: win("sc-reel", "Ad studio", status([[0, "Reading product details"], [1000, "Writing the script"], [2600, "Making the video"], [fin, "3 versions ready"]]), `
          <div class="script"><div class="src rv" data-at="300"><span>${pic("cream")}</span><span><b>Face cream</b><small>For dry skin</small></span></div>
            <ol>${d.lines.map(([k, text], i) => `<li ${at(start[i])} data-busy="${start[i]}"><small>${k}</small><span data-type="${text}" data-from="${1100 + i * 480}" data-dur="460"></span></li>`).join("")}</ol></div>
          <div class="view" data-at="1000"><span class="shot s1" data-at="1000"><span>${pic("cream")}</span></span><span class="shot s2" ${at(start[1])}><span>${pic("cream")}</span></span><span class="shot s3" ${at(start[2])}><span>${pic("cream")}</span><b>Shop now</b></span><div class="cap">${cap}</div></div>
          <div class="tl"><div class="tr clips"><i data-prog data-from="2600" data-dur="500"></i><i data-prog data-from="3000" data-dur="500"></i><i data-prog data-from="3400" data-dur="500"></i></div><div class="tr wave">${wave}</div><span class="head-line" data-prog="linear" data-from="2600" data-dur="7000"></span></div>
          <ul class="vers">${d.hooks.map((x, i) => `<li class="rv" ${at(fin + i * 220)}><b>Version ${i + 1}</b><span>${x}</span></li>`).join("")}</ul>`)
      };
    },

    chart(d) {
      const n = d.bars.length, x = (i) => (i / (n - 1)) * 100, y = (v) => 100 - v;
      const line = d.bars.reduce((s, [, v], i) => {
        if (!i) return `M0 ${y(v)}`;
        const mid = (x(i - 1) + x(i)) / 2;
        return s + `C${mid} ${y(d.bars[i - 1][1])} ${mid} ${y(v)} ${x(i)} ${y(v)}`;
      }, "");
      const low = d.bars[d.low];
      return {
        beats: [0, 2300, 6300], end: 10200,
        html: win("sc-chart", "Sales this week", status([[0, "Listening"], [2300, "Reading your sales"], [4600, "Finding the reason"], [6300, "Answer ready"]]), `
          <div class="ask">${icon("search")}<span data-type="${d.q}" data-from="500" data-dur="1500"></span></div>
          <div class="plot"><div class="grid"><span>₹100k</span><span>₹50k</span><span>₹0</span></div>
            <div class="area"><div class="draw" data-prog data-from="2400" data-dur="2000"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="fill" d="${line}V100H0z"/><path class="line" d="${line}"/></svg></div>
              <span class="pin" ${at(4600)} style="left:${x(d.low)}%;top:${y(low[1])}%"><em><b>₹${low[1]}k</b> on Thursday</em></span></div>
            <div class="days-x">${d.bars.map(([b], i) => `<span style="left:${x(i)}%">${b}</span>`).join("")}</div></div>
          <div class="ans"><p class="rv" ${at(6300)}>${d.a}</p><p class="rv todo" ${at(7900)}>${icon("check")}<span><b>Next step:</b> ${d.todo}</span></p></div>`)
      };
    },

    board(d) {
      const warn = /missing|higher|not a|stopped/i, n = d.rows.length, t0 = 1500, gap = 1350, fin = t0 + n * gap;
      return {
        beats: [0, 1100, fin], end: fin + 2300,
        html: win("sc-board", d.title, status([[0, "Getting the list"], [1100, "Checking each one"], [fin, "All checked"]]), `
          <div class="load" data-prog data-from="1100" data-dur="${fin - 1100}"></div>
          <ul>${d.rows.map(([ic, a, s, , b], i) => `<li ${at(t0 + (i + 1) * gap - 350)} data-busy="${t0 + i * gap}"><span class="thumb">${icon(ic)}</span><span class="rt"><b>${a}</b><small>${s}</small></span><span class="res"><i class="spin"></i><em class="${warn.test(b) ? "warn" : ""}">${b}</em></span></li>`).join("")}</ul>
          <p class="tip rv" ${at(fin)}>${d.note}</p>`)
      };
    },

    audit(d) {
      const t0 = 1700, gap = 1300, fin = t0 + d.rows.length * gap;
      return {
        beats: [0, 1200, fin], end: fin + 4100,
        html: win("sc-audit sc-board", "yourshop.example", status([[0, "Opening the website"], [1200, "Checking every page"], [fin, "Title suggested"]]), `
          <div class="load" data-prog data-from="1200" data-dur="${fin - 1200}"></div>
          <div class="gauge"><div class="ring" data-prog data-from="1500" data-dur="${fin - 1700}" style="--v:${d.score}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="val" cx="60" cy="60" r="52" pathLength="100"/></svg><b data-count="${d.score}" data-from="1500" data-dur="${fin - 1700}">0</b></div><span>Score out of 100</span></div>
          <ul>${d.rows.map(([a, b], i) => `<li ${at(t0 + (i + 1) * gap - 350)} data-busy="${t0 + i * gap}"><span class="rt"><b>${a}</b></span><span class="res"><i class="spin"></i><em class="${/first/i.test(b) ? "warn" : ""}">${b}</em></span></li>`).join("")}</ul>
          <div class="title-fix rv" ${at(fin)}><small>${d.page}</small><b>Suggested page title</b><p>${d.suggestedTitle}</p></div>`)
      };
    },

    calendar(d) {
      const pics = ["kurta-shop", "bag", "shoe", "folded", "bag", "cream"], fin = 10900;
      return {
        beats: [0, 1100, 6200], end: 13200,
        html: win("sc-cal", "Content plan", status([[0, "Learning your style"], [1100, "Creating posts"], [6200, "Friday preview"], [9800, "Waiting for your yes"], [fin, "Week scheduled"]]), `
          <div class="days">${d.posts.map(([day, title], i) => `<div class="day"><div class="post" ${at(1900 + i * 750)} data-busy="${1200 + i * 750}"><i class="spin"></i><span class="pimg p${i}">${pic(pics[i])}</span></div><div class="meta"><span><b>${title}</b><small>${day}, ${["10 am", "1 pm", "6 pm"][i % 3]}</small></span><span class="mark" ${at(fin + 150 + i * 90)}>${icon("check")}</span></div></div>`).join("")}</div>
          <div class="friday-post rv" ${at(6200)} data-off="9800"><span>${pic(pics[4])}</span>
            <div><b>Friday · ${d.posts[4][1]}</b><p>${d.caption}</p></div></div>
          <div class="approve"><span>6 posts for next week</span><span class="go"><span class="btn-fake" ${at(fin)}><i>Approve week</i><em>${icon("check")}Approved</em></span><span class="cursor" data-at="9800" data-busy="10700"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2l15 11.500-6.800 1L16 21l-3 1.500-3.700-6.800L4 20z" fill="#0A0A0A" stroke="#fff" stroke-width="1.500"/></svg></span></span></div>`)
      };
    },

    listing(d) {
      return {
        beats: [0, 2300, 8300], end: 10200,
        html: win("sc-list", "New listing", status([[0, "Looking at your photo"], [2300, "Writing the title"], [4700, "Writing key points"], [8300, "Ready to check"]]), `
          <div class="given"><span class="look studio"><span class="item-pic">${pic("kurta-cut")}</span><i class="beam" data-at="400" data-off="2300"></i></span><small>Your words</small><p class="field"><span data-type="${d.input}" data-from="500" data-dur="1500"></span></p></div>
          <div class="form"><small>Title</small><p class="field big" data-at="4600" data-busy="2300"><span data-type="${d.title}" data-from="2400" data-dur="2100"></span></p>
            <small>Key points</small><ul>${d.points.map((p, i) => `<li ${at(5700 + i * 1100)} data-busy="${4700 + i * 1100}">${mark}<span data-type="${p}" data-from="${4750 + i * 1100}" data-dur="900"></span></li>`).join("")}</ul>
            <p class="ready rv" ${at(8300)}>Check the details, then upload</p></div>`)
      };
    }
  };

  /* ---------- player ---------- */
  D.Player = function (stage, onTick) {
    const box = stage.parentElement;
    let scene, product, nodes = [], typed = [], counts = [], progs = [];
    let t = 0, playing = false, last = 0, raf = 0;

    const part = (el) => Math.max(0, Math.min(1, (t - +el.dataset.from) / +el.dataset.dur));
    const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    function draw() {
      nodes.forEach((n) => {
        const a = +n.dataset.at, b = n.dataset.busy;
        const on = t >= a && !(n.dataset.off && t >= +n.dataset.off);
        const busy = b !== undefined && t >= +b && t < Math.max(a, +b);
        if (n._on !== on) { n._on = on; n.classList.toggle("on", on); }
        if (n._busy !== busy) { n._busy = busy; n.classList.toggle("busy", busy); }
      });
      typed.forEach((n) => {
        const p = part(n), text = n.dataset.type.slice(0, Math.round(p * n.dataset.type.length));
        if (n.textContent !== text) n.textContent = text;
        n.classList.toggle("caret", p > 0 && p < 1);
      });
      counts.forEach((n) => { n.textContent = Math.round(ease(part(n)) * +n.dataset.count); });
      progs.forEach((n) => n.style.setProperty("--p", (n.dataset.prog === "linear" ? part(n) : ease(part(n))).toFixed(4)));
      box.style.setProperty("--t", (t / scene.end).toFixed(4));
      box.classList.toggle("still", !playing);
      onTick({ t, end: scene.end, playing, beats: scene.beats, beat: scene.beats.filter((b) => t >= b).length - 1 });
    }

    function frame(now) {
      if (!playing) return;
      t += Math.min(now - last, 100); last = now;
      if (t >= scene.end) { t = scene.end; playing = false; }
      draw();
      if (playing) raf = requestAnimationFrame(frame);
    }

    const api = {
      load(p) {
        cancelAnimationFrame(raf); playing = false; t = 0; product = p;
        scene = scenes[p.scene](p.demo);
        stage.innerHTML = scene.html;
        const all = (s) => [...stage.querySelectorAll(s)];
        nodes = all("[data-at]"); typed = all("[data-type]"); counts = all("[data-count]"); progs = all("[data-prog]");
        if (D.glass) D.glass(stage);
        draw();
      },
      play() {
        if (playing) return;
        if (t >= scene.end) { api.load(product); void stage.offsetWidth; }
        playing = true; last = performance.now();
        raf = requestAnimationFrame(frame); draw();
      },
      pause() { playing = false; cancelAnimationFrame(raf); draw(); },
      seek(ms) { t = Math.max(0, Math.min(scene.end, ms)); draw(); },
      chapter(i) { api.seek(scene.beats[i]); },
      get end() { return scene.end; },
      get playing() { return playing; }
    };
    return api;
  };
})();
