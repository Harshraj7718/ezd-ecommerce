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
  const pic = (file) => `<img class="ph ph-${file}" src="assets/img/${file}.webp" alt="" decoding="async">`;
  // Fetch them early, so no demo starts with an empty frame
  addEventListener("load", () => ["kurta-shop", "kurta-cut", "bag", "shoe", "cream", "folded", "festive", "outdoor"].forEach((f) => { new Image().src = `assets/img/${f}.webp`; }));
  const goods = { kurta: ["Red kurta", "Size M, ₹899", "kurta-shop"], shoe: ["White sneakers", "Size 6, ₹1,499", "shoe"], bag: ["Red handbag", "2 pieces, ₹2,200", "bag"] };

  /* ---------- shared pieces ---------- */
  // Small live label in the window header: working, working, done
  const status = (list) => `<span class="st">${list.map(([t, text], i) => {
    const end = i === list.length - 1;
    return `<span class="${end ? "ok" : ""}" ${at(t)} ${end ? "" : `data-off="${list[i + 1][0]}"`}>${end ? icon("check") : `<i class="spin"></i>`}${text}</span>`;
  }).join("")}</span>`;
  const win = (cls, title, st, body) => `<div class="sc win ${cls}" data-at="80"><header class="win-h"><b>${title}</b>${st}</header><div class="win-b">${body}</div></div>`;
  // A button that gets pressed at time T, with the hand that presses it
  const press = (T, before, after) => `<span class="go"><span class="btn-fake" ${at(T)}><i>${before}</i><em>${icon("check")}${after}</em></span><span class="tapper" data-at="${T - 1300}" data-busy="${T - 200}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2l15 11.500-6.800 1L16 21l-3 1.500-3.700-6.800L4 20z" fill="#0A0A0A" stroke="#fff" stroke-width="1.500"/></svg></span></span>`;
  const mark = `<span class="mark"><i class="spin"></i>${icon("check")}</span>`;

  /* ---------- scenes: each returns {html, beats, end} ---------- */
  const scenes = {
    // Messages are [who, text, extra]. "c" customer, "a" the AI, "n" a note,
    // "k" someone on your team presses Approve (extra: whose screen), "r" a review (extra: who wrote it).
    // acts are [message number, text], or [time in ms, text] in the older demos.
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
        if (who === "k" || who === "r") {
          out.push(`<div class="m n" ${at(t)}><div class="in"><div class="dx-card">${who === "r" ? `<span class="dx-stars">${icon("star").repeat(5)}</span>` : ""}<small>${item}</small><p>${text}</p>${who === "k" ? press(t + 2300, "Approve", "Approved") : ""}</div></div></div>`);
          t += who === "k" ? 3300 : 2600;
          return;
        }
        const card = item ? `<span class="good"><span>${pic(goods[item][2])}</span><span><b>${goods[item][0]}</b><small>${goods[item][1]}</small></span></span>` : "";
        out.push(`<div class="m ${who}" ${at(t)}><div class="in">${who === "n" ? `<div class="note${/<br>/.test(text) ? " dx-list" : ""}">${text}</div>`
          : `<div class="bub">${card}${text}<small>${time}${who === "a" ? icon("ticks") : ""}</small></div>`}</div></div>`);
        t += i === d.msgs.length - 1 ? 0 : 1150 + Math.min(text.length * 13, 850);
      });
      const last = times[times.length - 1], span = d.acts[d.acts.length - 1][0], byMsg = span < d.msgs.length;
      const acts = d.acts.map(([a, s]) => {
        const done = byMsg ? times[a] : Math.round((a / span) * last);
        return `<li ${at(done)} data-busy="${done - 800}">${mark}<span>${s}</span></li>`;
      }).join("");
      return {
        beats: d.chapters ? [0, ...d.chapters.map((n) => times[n] - (d.msgs[n][0] === "a" ? 1150 : 0))] : [0, times[1] - 1150, last],
        end: last + Math.max(1700, Math.min(d.msgs[d.msgs.length - 1][1].length * 28, 3200)),
        html: `<div class="sc sc-chat" data-at="80">
          <div class="phone"><div class="phone-top"><span class="ava">${D.logoMark}</span><span><b>${d.title}</b><small>${d.sub}</small></span></div><div class="thread">${out.join("")}</div></div>
          <div class="win log"><header class="win-h"><b>What the AI did</b></header><ol style="--n:${d.acts.length}">${acts}</ol></div></div>`
      };
    },

    photo() {
      const looks = [["Studio", "studio", 3300], ["Festive", "festive", 4900], ["Outdoor", "outdoor", 6500], ["Close-up", "close", 8100]];
      const look = (k) => `<span class="look ${k}"><span class="item-pic">${pic("kurta-cut")}</span></span>`;
      return {
        beats: [0, 1500, 8600], end: 10600,
        html: win("sc-photo", "Photo studio", status([[0, "Photo received"], [1500, "Removing background"], [3300, "Setting light and scene"], [8900, "4 pictures ready"]]), `
          <div class="canvas"><span class="look rawshot"><span class="item-pic">${pic("kurta-shop")}</span></span>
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
        beats: [0, 2300, 6300], end: 11600,
        html: win("sc-chart", "Sales this week", status([[0, "Listening"], [2300, "Reading your sales"], [4600, "Finding the reason"], [6300, "Answer ready"]]), `
          <div class="ask">${icon("search")}<span data-type="${d.q}" data-from="500" data-dur="1500"></span></div>
          <div class="plot"><div class="grid"><span>₹100k</span><span>₹50k</span><span>₹0</span></div>
            <div class="area"><div class="draw" data-prog data-from="2400" data-dur="2000"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="fill" d="${line}V100H0z"/><path class="line" d="${line}"/></svg></div>
              <span class="pin" ${at(4600)} style="left:${x(d.low)}%;top:${y(low[1])}%"><em><b>₹${low[1]}k</b> on Thursday</em></span></div>
            <div class="days-x">${d.bars.map(([b], i) => `<span style="left:${x(i)}%">${b}</span>`).join("")}</div></div>
          <div class="ans"><p class="rv" ${at(6300)}>${d.a}</p><p class="rv todo" ${at(7900)}>${icon("check")}<span><b>Next step:</b> ${d.todo}<small>${d.why}</small></span></p></div>`)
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
      const t0 = 1700, gap = 1300, fin = t0 + d.rows.length * gap, open = fin + 1300, [name, now, title] = d.page;
      return {
        beats: [0, 1200, fin], end: open + 5200,
        html: win("sc-audit sc-board", "yourshop.example", status([[0, "Opening the website"], [1200, "Checking every page"], [fin, "Fix list ready"], [open + 600, "Writing a title"], [open + 2900, "Title ready"]]), `
          <div class="load" data-prog data-from="1200" data-dur="${fin - 1200}"></div>
          <div class="gauge"><div class="ring" data-prog data-from="1500" data-dur="${fin - 1700}" style="--v:${d.score}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="val" cx="60" cy="60" r="52" pathLength="100"/></svg><b data-count="${d.score}" data-from="1500" data-dur="${fin - 1700}">0</b></div><span>Score out of 100</span></div>
          <ul>${d.rows.map(([a, b], i) => `<li ${at(t0 + (i + 1) * gap - 350)} data-busy="${t0 + i * gap}"><span class="rt"><b>${a}</b></span><span class="res"><i class="spin"></i><em class="${/first/i.test(b) ? "warn" : ""}">${b}</em></span></li>`).join("")}</ul>
          <div class="dx-sheet dx-page" ${at(open)}><span class="dx-pic">${pic("kurta-shop")}</span><div><small>Fixing: ${d.rows[0][0]}</small><b>${name}</b><p class="dx-old">${now}</p>
            <small>Suggested search title</small><p class="field"><span data-type="${title}" data-from="${open + 700}" data-dur="2100"></span></p></div></div>`)
      };
    },

    calendar(d) {
      const pics = ["kurta-shop", "bag", "shoe", "folded", "bag", "cream"], open = 6700, shut = 11300, fin = 13000, [day, title] = d.posts[d.open.post];
      return {
        beats: [0, 1100, 6600], end: 15300,
        html: win("sc-cal", "Content plan", status([[0, "Learning your style"], [1100, "Creating posts"], [6200, "Waiting for your yes"], [fin, "Week scheduled"]]), `
          <div class="days">${d.posts.map(([day, title], i) => `<div class="day"><div class="post" ${at(1900 + i * 750)} data-busy="${1200 + i * 750}"><i class="spin"></i><span class="pimg p${i}">${pic(pics[i])}</span></div><div class="meta"><span><b>${title}</b><small>${day}, ${["10 am", "1 pm", "6 pm"][i % 3]}</small></span><span class="mark" ${at(fin + 150 + i * 90)}>${icon("check")}</span></div></div>`).join("")}
            <div class="dx-sheet dx-post" ${at(open)} data-off="${shut}"><span class="dx-pic">${pic(pics[d.open.post])}</span><div><small>${day}, 1 pm</small><b>${title}</b><p>${d.open.text}</p></div></div></div>
          <div class="approve"><span>6 posts for next week</span>${press(fin, "Approve week", "Approved")}</div>`)
      };
    },

    listing(d) {
      // The point in d.ask is held back until the seller says yes to it
      const n = d.ask.before, T = 5700 + n * 1100 + 1900, when = d.points.map((_, k) => k < n ? 5700 + k * 1100 : T + 1300 + (k - n) * 1100);
      const asked = when[n - 1] + 300, fin = when[when.length - 1] + 500;
      return {
        beats: [0, 2300, asked], end: fin + 2200,
        html: win("sc-list", "New listing", status([[0, "Looking at your photo"], [2300, "Writing the title"], [4700, "Writing key points"], [asked, "Waiting for you"], [T + 300, "Adding it"], [fin, "Ready to check"]]), `
          <div class="given"><span class="look studio"><span class="item-pic">${pic("kurta-cut")}</span><i class="beam" data-at="400" data-off="2300"></i></span><small>Your words</small><p class="field"><span data-type="${d.input}" data-from="500" data-dur="1500"></span></p></div>
          <div class="form"><small>Title</small><p class="field big" data-at="4600" data-busy="2300"><span data-type="${d.title}" data-from="2400" data-dur="2100"></span></p>
            <small>Key points</small><ul>${d.points.map((p, k) => `<li ${at(when[k])} data-busy="${when[k] - 1000}">${mark}<span data-type="${p}" data-from="${when[k] - 950}" data-dur="900"></span></li>`).join("")}</ul>
            <div class="dx-swap"><p class="dx-check rv" ${at(asked)} data-off="${T + 600}"><span>${d.ask.q}</span>${press(T, "Yes", "Yes")}</p><p class="ready rv" ${at(fin)}>Check the details, then upload</p></div></div>`)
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
