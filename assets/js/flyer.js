/* Ezu, the flying helper: a red and gold bot with feather wings, drawn in real 3D.
   Ezu sits on the "Ask Ezu" button like a small bird: breathes, blinks, looks around, ruffles its feathers.
   While the page scrolls Ezu takes off and flies beside it: hard wing strokes when you scroll fast,
   a glide when you slow down. When the page stops, Ezu lands on the button again.
   On phones it stays in the bottom bar, so it never covers the page. Tap it to open the chat.
   3D by three.js (https://threejs.org, MIT licence). Without it the page works the same, only without the bot. */
(function () {
  const D = window.EZD;
  if (!D.chat) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);

  addEventListener("load", () => setTimeout(() => {
    const s = document.createElement("script");
    s.src = "https://unpkg.com/three@0.160.1/build/three.min.js";
    s.integrity = "sha384-qOkzR5Ke/XkQxuGVJ9hpFEpDlcoLtWwVYhnJf06cLIZa2vaIptSqaubivErzmD5O";
    s.crossOrigin = "anonymous";
    s.onload = () => { try { start(window.THREE); } catch (e) { const f = $(".flyer"); if (f) f.remove(); } };
    document.head.append(s);
  }, 900));

  /* ---------- the bot ---------- */
  function build(T, renderer) {
    const scene = new T.Scene();
    // Studio lights, seen only as reflections on the ball and the feathers
    const room = new T.Scene();
    const lamp = (color, power, w, h, x, y, z) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
    };
    room.background = new T.Color("#1A0705");
    lamp("#FFF4E4", 9, 5, 3, -4, 6, 4); lamp("#FFB46A", 6, 2, 6, 7, 1, 2); lamp("#FF3A1C", 4, 7, 3, 0, -6, 2);
    lamp("#FFFFFF", 5, 1.2, 5, -7, 0, 1); lamp("#FFD9A0", 3, 5, 3, 1, 3, -7);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, .03).texture;
    const key = new T.DirectionalLight("#FFF0DC", 2.2); key.position.set(-3, 5, 5); scene.add(key);

    const bot = new T.Group(); scene.add(bot);
    const red = new T.MeshPhysicalMaterial({ color: "#C41405", metalness: .55, roughness: .24, clearcoat: 1, clearcoatRoughness: .08 });
    const gold = new T.MeshStandardMaterial({ color: "#F2B65A", metalness: 1, roughness: .2 });
    const glass = new T.MeshPhysicalMaterial({ color: "#070302", metalness: 0, roughness: .22, clearcoat: .35, clearcoatRoughness: .1, envMapIntensity: .4 });
    const add = (g, m, to = bot) => { const x = new T.Mesh(g, m); to.add(x); return x; };
    const line = (pts, r, closed) => new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed), 90, r, 8, closed);

    add(new T.SphereGeometry(1, 64, 48), red);
    // Dark glass face, slightly raised from the ball
    const face = [], idx = [], A = 48, R = 12, fa = .7, fb = .47, fy = .02;
    const on = (x, y) => Math.sqrt(Math.max(0, 1 - x * x - y * y));
    for (let i = 0; i <= R; i++) for (let a = 0; a <= A; a++) {
      const t = a / A * Math.PI * 2, u = i / R, c = Math.cos(t), s = Math.sin(t);
      const x = fa * u * Math.sign(c) * Math.pow(Math.abs(c), .8), y = fy + fb * u * Math.sign(s) * Math.pow(Math.abs(s), .8);
      face.push(x, y, on(x, y) + .012 + .05 * (1 - u * u));
      if (i < R && a < A) { const k = i * (A + 1) + a; idx.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); }
    }
    const fg = new T.BufferGeometry(); fg.setAttribute("position", new T.Float32BufferAttribute(face, 3)); fg.setIndex(idx); fg.computeVertexNormals();
    add(fg, glass);
    const rim = [];
    for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), x = fa * Math.sign(c) * Math.pow(Math.abs(c), .8), y = fy + fb * Math.sign(s) * Math.pow(Math.abs(s), .8); rim.push(new T.Vector3(x, y, on(x, y) + .01)); }
    add(line(rim, .038, true), gold);
    // Gold side rings with a cap, like headphones, and two bands round the back
    [-1, 1].forEach((s) => {
      const ring = add(new T.TorusGeometry(.46, .05, 14, 60), gold); ring.rotation.y = Math.PI / 2; ring.position.x = s * .89;
      const cap = add(new T.SphereGeometry(.36, 32, 20), gold); cap.scale.x = .3; cap.position.x = s * .93;
      const dot = add(new T.SphereGeometry(.17, 24, 16), red); dot.scale.x = .4; dot.position.x = s * 1.03;
    });
    [.52, -.62].forEach((y) => {
      const r = on(0, y) + .008, p = [];
      for (let i = 0; i <= 24; i++) { const t = mix(-.28, Math.PI + .28, i / 24); p.push(new T.Vector3(Math.cos(t) * r, y, -Math.sin(t) * r)); }
      add(line(p, .026, false), gold);
    });

    // Eyes
    const glow = document.createElement("canvas"); glow.width = glow.height = 64;
    const gg = glow.getContext("2d"), gr = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,190,110,.75)"); gr.addColorStop(1, "rgba(255,120,40,0)"); gg.fillStyle = gr; gg.fillRect(0, 0, 64, 64);
    const glowMap = new T.CanvasTexture(glow), eyes = new T.Group(); glowMap.colorSpace = T.SRGBColorSpace; bot.add(eyes);
    [-.25, .25].forEach((x) => {
      const e = add(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: "#FFE9CC", toneMapped: false }), eyes);
      e.scale.set(.095, .15, .04); e.position.set(x, .04, on(x, .04) + .055);
      const h = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color: "#FF5A1E", opacity: .75, toneMapped: false, blending: T.AdditiveBlending, depthWrite: false }));
      h.scale.set(.7, .8, 1); h.position.set(x, .04, 1.12); eyes.add(h);
    });

    // Santa hat, only in the Christmas and New Year days
    let hat = null;
    if (D.festive) {
      hat = new T.Group(); bot.add(hat); hat.position.y = .7; hat.rotation.set(-.1, 0, -.1);
      const cloth = new T.MeshStandardMaterial({ color: "#D8190A", roughness: .78, metalness: 0, emissive: "#4A0500", emissiveIntensity: .5, side: T.DoubleSide }), fur = new T.MeshStandardMaterial({ color: "#FFFFFF", roughness: 1, emissive: "#8A8078", emissiveIntensity: .4 });
      const path = new T.CatmullRomCurve3([[0, 0], [.02, .42], [.16, .84], [.52, 1.04], [.92, .8]].map(([x, y]) => new T.Vector3(x, y, 0))), hp = [], hi = [], U = 26, V = 28;
      for (let i = 0; i <= U; i++) {
        const u = i / U, c = path.getPoint(u), g = path.getTangent(u), r = .68 * Math.pow(1 - u, .82) + .05 + Math.sin(u * 17) * .018 * (1 - u);
        for (let j = 0; j <= V; j++) { const a = j / V * Math.PI * 2, s = Math.cos(a) * r; hp.push(c.x + g.y * s, c.y - g.x * s, Math.sin(a) * r); if (i < U && j < V) { const k = i * (V + 1) + j; hi.push(k, k + V + 1, k + 1, k + 1, k + V + 1, k + V + 2); } }
      }
      const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.Float32BufferAttribute(hp, 3)); hg.setIndex(hi); hg.computeVertexNormals(); add(hg, cloth, hat);
      const puff = new T.IcosahedronGeometry(1, 1), tufts = new T.InstancedMesh(puff, fur, 150), m4 = new T.Matrix4();
      for (let i = 0; i < 110; i++) { const a = i / 110 * Math.PI * 2 * 2, r = .69 + (Math.random() - .5) * .1, s = .1 + Math.random() * .05; m4.makeScale(s, s, s).setPosition(Math.cos(a) * r, .02 + (Math.random() - .5) * .14, Math.sin(a) * r); tufts.setMatrixAt(i, m4); }
      const tip = path.getPoint(1);
      for (let i = 110; i < 150; i++) { const v = new T.Vector3().randomDirection().multiplyScalar(.13), s = .08 + Math.random() * .03; m4.makeScale(s, s, s).setPosition(tip.x + .03 + v.x, tip.y - .06 + v.y, v.z); tufts.setMatrixAt(i, m4); }
      hat.add(tufts);
    }

    /* wings: three rows of feathers fanned out from a gold arm */
    const vane = document.createElement("canvas"); vane.width = 64; vane.height = 256;
    const v = vane.getContext("2d"), base = v.createLinearGradient(0, 0, 64, 0);
    base.addColorStop(0, "#8A6234"); base.addColorStop(.3, "#E9CC98"); base.addColorStop(.55, "#FFF8E8"); base.addColorStop(.85, "#F1DAB0"); base.addColorStop(1, "#C79E62");
    v.fillStyle = base; v.fillRect(0, 0, 64, 256);
    v.strokeStyle = "rgba(110,66,20,.34)"; v.lineWidth = 1.6;
    for (let y = -40; y < 300; y += 8) { v.beginPath(); v.moveTo(32, y); v.lineTo(0, y - 26); v.moveTo(32, y); v.lineTo(64, y - 26); v.stroke(); }
    v.fillStyle = "#A8742F"; v.fillRect(30.500, 0, 3, 256);
    const vaneMap = new T.CanvasTexture(vane); vaneMap.colorSpace = T.SRGBColorSpace; vaneMap.anisotropy = 4;
    const silk = new T.MeshStandardMaterial({ map: vaneMap, color: "#FFF1D8", metalness: .42, roughness: .34, side: T.DoubleSide, emissive: "#4A2A0C", emissiveIntensity: .5 });
    const silks = ["#FFF1D8", "#FBE3BE", "#F1D2A2"].map((c) => { const m = silk.clone(); m.color.set(c); return m; });
    let seed = 7; const odd = () => (seed = (seed * 73 + 41) % 1009) / 1009 - .5; // same small differences every time
    const N = 14, pos = [], uv = [], fi = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, w = .5 * Math.pow(Math.min(1, t * 3.2 + .12), .6) * Math.pow(1 - Math.pow(t, 3.2), .62);
      for (let j = 0; j <= 4; j++) { const s = j / 2 - 1; pos.push(t, s * w - .13 * t * t, .16 * (1 - s * s) * w); uv.push(j / 4, t); }
      if (i < N) for (let j = 0; j < 4; j++) { const k = i * 5 + j; fi.push(k, k + 5, k + 1, k + 1, k + 5, k + 6); }
    }
    const feather = new T.BufferGeometry(); feather.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); feather.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); feather.setIndex(fi); feather.computeVertexNormals();
    const arm = new T.CatmullRomCurve3([[0, 0], [.32, .36], [.74, .66], [1.16, .84]].map(([x, y]) => new T.Vector3(x, y, 0)));
    const rows = [[11, 2.05, .78, .4, 56, -14, 0], [10, 1.12, .5, .3, 62, -6, .05], [8, .6, .3, .24, 68, 4, .09]];
    const wings = [1, -1].map((side) => {
      const hold = new T.Group(); hold.scale.x = side; hold.position.set(side * .4, .74, -.16); bot.add(hold);
      const w = new T.Group(); hold.add(w);
      const all = [];
      rows.forEach(([n, long, short, wide, a0, a1, z]) => {
        for (let i = 0; i < n; i++) {
          const k = i / (n - 1), f = new T.Mesh(feather, silks[Math.min(2, Math.floor(k * 2.2 + odd() + .5))] || silk), at = arm.getPoint(1 - k * .94);
          f.position.set(at.x, at.y, z - i * .012);
          const len = mix(long, short, Math.pow(k, .85)) * (1 + odd() * .12);
          f.scale.set(len, wide, .5);
          f.userData = { a: (mix(a0, a1, k) + odd() * 5) * Math.PI / 180, k, o: odd() * 6 };
          f.rotation.z = f.userData.a; w.add(f); all.push(f);
        }
      });
      const bone = new T.TubeGeometry(arm, 24, .055, 8, false); const b = new T.Mesh(bone, gold); b.position.z = .1; w.add(b);
      [[0, .13], [1, .075]].forEach(([t, r]) => { const c = new T.Mesh(new T.SphereGeometry(r, 20, 14), gold); c.position.copy(arm.getPoint(t)); c.position.z = .1; w.add(c); });
      return { w, all };
    });

    // beat: where in the stroke, amp: how big the stroke, fold: 0 open, 1 closed at rest, ruffle: shaking the feathers
    return { scene, bot, eyes, hat, pose(beat, amp, fold, ruffle, t) {
      const s = Math.sin(beat + .35 * Math.sin(beat)), c = Math.cos(beat); // the down stroke is quicker than the up stroke
      wings.forEach(({ w, all }, side) => {
        w.rotation.z = mix(-.16 + s * .5 * amp, -.62, fold) + Math.sin(t * 1.7 + side) * .02 + ruffle * Math.sin(t * 46 + side) * .07;
        w.rotation.y = mix(.26 + c * .36 * amp, .62, fold);
        w.rotation.x = mix(-.1 + c * .18 * amp, .1, fold);
        all.forEach((f) => {
          const u = f.userData, open = u.a - Math.cos(beat - u.k * 1.1) * .16 * amp * (1 - u.k * .4), shut = .5 + (u.a - .5) * .62;
          f.rotation.z = mix(open, shut, fold) + ruffle * Math.sin(t * 38 + u.o * 5) * .09 + Math.sin(t * 2.3 + u.o) * .012;
          f.rotation.x = Math.sin(beat - .8) * .2 * amp * (1 - fold);
        });
      });
    } };
  }

  /* ---------- flying ---------- */
  function start(T) {
    const small = () => innerWidth < 700;
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "flyer"; btn.tabIndex = -1; btn.setAttribute("aria-hidden", "true");
    document.body.append(btn);
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    btn.append(renderer.domElement);
    const cam = new T.PerspectiveCamera(26, 1, 1, 60);
    const me = build(T, renderer), VIEW = 7; // the drawing is 7 units wide, the ball is 2
    cam.position.set(0, .35, VIEW / 2 / Math.tan(13 * Math.PI / 180));
    let size = 0;
    const fitSize = () => { const s = innerWidth < 960 ? 106 : 224; if (s === size) return; size = s; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(s, s); Object.assign(renderer.domElement.style, { marginLeft: -s / 2 + "px", marginTop: -s / 2 - .35 / VIEW * s + "px" }); };

    const dust = document.createElement("canvas"); dust.className = "sparks"; dust.setAttribute("aria-hidden", "true"); document.body.append(dust);
    const pen = dust.getContext("2d"); let bits = [], dirty = false;

    const ball = () => size / VIEW; // radius of the ball on screen
    const docked = () => innerWidth < 960;
    // Where Ezu sits: on the button, in the bottom bar on phones, or on the top edge of the chat
    const home = () => {
      if (D.chat.isOpen) { const r = $("#chat").getBoundingClientRect(); if (innerWidth < 621) return { x: r.left + 54, y: r.top + $("#chat header").offsetHeight / 2 + 6 }; return { x: r.right - 84, y: Math.max(66, r.top - ball() * .8) }; }
      if (docked()) { const r = $("#dock").getBoundingClientRect(); return { x: 55, y: r.top + 40 }; }
      const r = $("#ask").getBoundingClientRect(); return { x: r.left + r.width * .34, y: r.top - ball() * .9 };
    };
    // Where Ezu flies while the page scrolls: down the right edge, a little ahead of the scroll.
    // On phones it flies inside the bottom bar, so it never covers the text.
    const beside = (t) => {
      if (docked()) return { x: 55 + Math.sin(t * 2.1) * 4, y: $("#dock").getBoundingClientRect().top + 44 + Math.sin(t * 3.3) * 2 + way * 2 };
      const w = document.documentElement.clientWidth;
      return { x: w - Math.max(62, Math.min(104, (w - 1184) / 4)) + Math.sin(t * .83) * 6, y: innerHeight * (.45 + way * .2) + Math.sin(t * 1.27) * innerHeight * .05 };
    };

    let still = calm;
    try { still = still || localStorage.getItem("ezd-still") === "1"; } catch (e) {}
    let leg = null, ride = false, moved = -9, pace = 0, way = 0, seenY = scrollY, landed = false, base = home();
    let x = innerWidth + 90, y = innerHeight * .3, vx = 0, vy = 0, beat = 0, amp = 1, fold = 0, crouch = 0, ruffle = 0, nextRuffle = 5, glide = 0, tired = 0, far = 1; // far: smaller in the air, so the wings fit beside the page
    let rx = 0, ry = 0, rz = 0, ex = 0, ey = 0, gx = 0, gy = 0, look = 0, tilt = 0, nextTilt = 3, blink = 2, twice = false, mood = "", moodT = 0;
    let mx = 0, my = 0, mouse = -9, last = 0, raf = 0, time = 0;
    addEventListener("pointermove", (e) => { mx = e.clientX; my = e.clientY; mouse = time; }, { passive: true });

    // Take off towards a point on a curved path
    const flyTo = (p, hop) => {
      const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1, side = Math.random() < .5 ? -1 : 1, bow = d * rnd(.1, .24) * side;
      leg = { t: 0, d: clamp(.6 + d / 720, .8, 2.7), x0: x, y0: y, x1: p.x, y1: p.y, cx: x + dx / 2 - dy / d * bow, cy: clamp(y + dy / 2 + dx / d * bow - 40, 110, innerHeight - 90), wait: landed && !hop ? .26 : 0, len: d };
      landed = false; glide = 0; tired = rnd(.5, .9);
    };
    const draw = () => {
      btn.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      me.bot.rotation.set(rx, ry, rz);
      me.eyes.position.set(ex * .1, ey * .07, 0);
      renderer.render(me.scene, cam);
    };
    const rest = () => { fitSize(); base = home(); x = base.x; y = base.y; leg = null; ride = false; landed = true; fold = .8; ry = -.24; rx = .04; rz = .05; ex = -.3; ey = 0; me.bot.scale.set(1, 1, 1); me.eyes.scale.y = 1; me.eyes.children.forEach((e) => { if (e.isSprite) e.visible = true; }); me.pose(.6, 0, fold, 0, 0); draw(); };

    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; const t = time += dt;
      const ease = (r) => 1 - Math.exp(-dt * r);
      const el = document.activeElement || {}, typing = /^(INPUT|TEXTAREA)$/.test(el.tagName || "") && el.type !== "range" && el.type !== "checkbox";
      const busy = D.chat.isOpen || typing;

      /* what to do next */
      const h = home(), d = scrollY - seenY; seenY = scrollY;
      if (Math.abs(d) > .5) moved = t;
      pace = mix(pace, clamp(Math.abs(d) / dt / 1600, 0, 1), ease(7)); // how fast the page moves, 0 to 1
      way = mix(way, Math.abs(d) > .5 ? Math.sign(d) : 0, ease(3)); // 1 is down, -1 is up
      if (t - moved < .4 && !busy) {
        if (!ride) { ride = true; hover = { x, y }; if (landed) { crouch = 1; vy -= docked() ? 40 : 220; } } // push off
        landed = false; leg = null;
      } else if (ride) { ride = false; base = h; flyTo(h); leg.home = true; }
      else if (!leg) {
        const away = Math.hypot(h.x - base.x, h.y - base.y);
        if (landed && away > 40) { base = h; flyTo(h); leg.home = true; } else if (landed) base = h; // the button or the chat moved
        else { base = h; flyTo(h); leg.home = true; }
      }

      /* moving */
      let tx, ty, going = 0, rise = 0;
      if (ride) {
        const b = beside(t), go = ease(docked() ? 6 : 2.4);
        hover.x = mix(hover.x, b.x, go); hover.y = mix(hover.y, b.y, go); tx = hover.x; ty = hover.y;
        going = .3 + pace * .6; rise = -way * .5; crouch = mix(crouch, 0, ease(14));
      } else if (leg && leg.wait > 0) { leg.wait -= dt; crouch = mix(crouch, 1, ease(16)); tx = leg.x0; ty = leg.y0 + 4; }
      else if (leg) {
        crouch = mix(crouch, 0, ease(18));
        leg.t = Math.min(1, leg.t + dt / leg.d);
        const k = leg.t, u = k * k * (3 - 2 * k), q = 1 - u;
        tx = q * q * leg.x0 + 2 * q * u * leg.cx + u * u * leg.x1; ty = q * q * leg.y0 + 2 * q * u * leg.cy + u * u * leg.y1;
        going = Math.sin(Math.PI * k); rise = clamp((leg.t > .5 ? leg.y1 - leg.cy : leg.cy - leg.y0) / 200, -1, 1);
        if (leg.t >= 1 && Math.hypot(tx - x, ty - y) < 9) { if (leg.home) { landed = true; crouch = .9; nextRuffle = rnd(.35, .9); } leg = null; }
      } else if (landed) { crouch = mix(crouch, 0, ease(7)); tx = h.x; ty = h.y; }
      else { tx = x; ty = y; const p = hover; tx = p.x; ty = p.y; }
      if (leg) hover = { x: leg.x1, y: leg.y1 };
      // Air is never still: small uneven drift, less when sitting
      const air = landed ? 0 : docked() ? .25 : 1;
      tx += air * (Math.sin(t * .9) * 5 + Math.sin(t * 2.17 + 1) * 3 + Math.sin(t * 3.7 + 4) * 1.4); ty += air * (Math.sin(t * 1.21 + 2) * 6 + Math.sin(t * 2.6) * 2.5);
      const pull = landed ? 190 : 74, slow = landed ? 24 : 14;
      vx += ((tx - x) * pull - vx * slow) * dt; vy += ((ty - y) * pull - vy * slow) * dt;
      x += vx * dt; y += vy * dt;
      const speed = Math.hypot(vx, vy);
      btn.classList.toggle("fast", speed > 170);

      /* wings: work hard to climb and to brake, rest on the glide, close when sitting */
      if (leg && going > .75 && glide <= 0 && (tired -= dt) < 0 && leg.len > 380) { glide = rnd(.3, .55); tired = rnd(.5, .9); }
      glide -= dt;
      const brake = leg && leg.t > .74 && leg.t < 1 ? 1 : 0;
      const effort = landed ? 0 : glide > 0 ? .12 : clamp(.56 + going * .3 - rise * .24 + brake * .25, .3, 1);
      amp = mix(amp, landed ? 0 : effort, ease(glide > 0 ? 9 : 7));
      fold = mix(fold, landed ? (mood === "open" || mood === "talk" ? .55 : .92) : 0, ease(landed ? 4.5 : 11));
      beat += dt * mix(9, 21, effort) * (landed ? .25 : 1);
      nextRuffle -= dt; if (landed && nextRuffle < 0) { ruffle = 1; nextRuffle = rnd(6, 13); }
      ruffle = Math.max(0, ruffle - dt * 1.7);
      me.pose(beat, amp, fold * (1 - ruffle * .35), ruffle, t);

      /* looking: the eyes go first, the head follows */
      if (mood === "think") { look = .3; gx = -.35; gy = -.55; }
      else if (typing && D.chat.isOpen) { const r = el.getBoundingClientRect(); gx = clamp((r.left + 60 - x) / 260, -1, 1); gy = clamp((r.top - y) / 420, -1, 1); look = .3; }
      else if (ride) { gx = -.3; gy = way * .75; look = .4; }
      else if (t - mouse < 1.8) { gx = clamp((mx - x) / 420, -1, 1); gy = clamp((my - y) / 420, -1, 1); look = .5; }
      else if ((look -= dt) < 0) { look = rnd(.9, 3.2); const mid = x > innerWidth / 2 ? -.35 : .35; gx = clamp(mid + rnd(-.6, .6), -1, 1); gy = rnd(-.35, .4); }
      ex = mix(ex, gx, ease(18)); ey = mix(ey, -gy, ease(18));
      if ((nextTilt -= dt) < 0) { nextTilt = rnd(2, 5.500); tilt = Math.random() < .5 ? 0 : rnd(-.2, .2); }
      if (mood === "listen") tilt = .16;
      const fast = clamp(speed / 520, 0, 1);
      ry = mix(ry, mix(gx * .62, clamp(vx / 620, -1, 1), fast), ease(5));
      rx = mix(rx, mix(gy * .34, clamp(vy / 1500, -.3, .3) + .14 * going, fast) + (ride ? way * pace * .3 : 0) - brake * .3 + (mood === "talk" ? Math.sin(t * 7.5) * .07 : 0), ease(6));
      rz = mix(rz, mix(tilt, clamp(-vx / 1500, -.42, .42), fast), ease(5));

      if (me.hat) me.hat.rotation.z = mix(me.hat.rotation.z, -.1 + clamp(vx / 2600, -.12, .12) + Math.sin(t * 2.1) * .02 + ruffle * Math.sin(t * 30) * .04, ease(4));

      /* eyelids: soft blinks, sometimes two in a row */
      blink -= dt; if (blink < -.17) { twice = !twice && Math.random() < .22; blink = twice ? .09 : rnd(1.8, 5.500); }
      const lid = blink < 0 ? Math.abs(blink + .085) / .085 : 1, mild = mood === "think" ? .7 : mood === "talk" || mood === "open" ? .74 : 1;
      me.eyes.scale.y = Math.max(.07, lid * mild);
      me.eyes.children.forEach((e) => { if (e.isSprite) e.visible = lid > .35; });
      if ((moodT -= dt) < 0) mood = "";

      /* breathing, and a soft squash on take-off and landing */
      const breath = Math.sin(t * (landed ? 1.9 : 3.1)) * .011, squash = crouch * .1;
      far = mix(far, ride && !docked() ? .74 : 1, ease(3));
      me.bot.scale.set((1 + squash * .6 - breath * .4) * far, (1 - squash + breath) * far, (1 + squash * .6) * far);
      me.bot.position.y = -squash * .8 - Math.cos(beat) * .09 * amp;

      /* a little gold dust, mostly from hard wing strokes */
      if (!docked() && bits.length < 60 && Math.random() < (fast > .3 ? .34 : ruffle > .4 ? .3 : .012)) bits.push({ x: x + rnd(-26, 26), y: y + rnd(-26, 18), vx: vx * .1 + rnd(-14, 14), vy: vy * .08 + rnd(4, 24), a: 1, r: rnd(.6, 1.7), d: rnd(.8, 1.7) });
      if (bits.length || dirty) {
        if (dust.width !== innerWidth || dust.height !== innerHeight) { dust.width = innerWidth; dust.height = innerHeight; }
        pen.clearRect(0, 0, dust.width, dust.height); dirty = bits.length > 0;
        const dark = document.documentElement.dataset.theme !== "light";
        bits = bits.filter((b) => (b.a -= dt / b.d) > 0);
        bits.forEach((b) => { b.vx += Math.sin(t * 3 + b.r * 9) * 22 * dt; b.x += b.vx * dt; b.y += b.vy * dt; pen.globalAlpha = b.a * .85; pen.fillStyle = dark ? "#FFD48A" : "#C9851E"; pen.beginPath(); pen.arc(b.x, b.y, b.r * (.5 + b.a / 2), 0, 7); pen.fill(); });
      }
      draw();
    }
    let hover = { x, y };
    const run = () => {
      cancelAnimationFrame(raf); raf = 0; fitSize();
      if (still) { bits = []; pen.clearRect(0, 0, dust.width, dust.height); btn.classList.remove("fast"); me.bot.position.y = 0; rest(); }
      else if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };
    document.addEventListener("visibilitychange", run);
    addEventListener("resize", () => { fitSize(); if (still) rest(); });
    addEventListener("ezd-chat", (e) => {
      mood = e.detail; moodT = mood === "think" ? 2.4 : mood === "listen" ? 1.2 : 1.8;
      if (still) rest();
    });
    btn.onclick = () => D.chat.isOpen ? D.chat.close() : D.chat.open();

    const stop = $("#still");
    const label = () => { stop.textContent = still ? "Let it fly" : "Stop flying"; };
    if (!calm) { stop.hidden = false; label(); }
    stop.removeAttribute("aria-pressed");
    stop.onclick = () => { still = !still; try { localStorage.setItem("ezd-still", still ? "1" : "0"); } catch (e) {} label(); run(); };
    // Ezu's portrait for the chat header
    rest(); const face = $("#ezu-face"); face.src = renderer.domElement.toDataURL(); face.hidden = false;
    if (!still) { x = innerWidth + 90; y = innerHeight * .3; landed = false; fold = 0; amp = 1; hover = { x, y }; } // flies in from the side
    run(); requestAnimationFrame(() => btn.classList.add("on"));
    D.flyer = { rest, look: () => ({ x, y, landed, ride, fold, amp, still }) };
  }
})();
