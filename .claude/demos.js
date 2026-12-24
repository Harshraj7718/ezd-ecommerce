/* test helper: plays every demo to several points and looks for cut or overlapping text */
window.demos = async () => {
  const bad = [];
  for (const p of EZD.products) {
    EZD.show(p.id); const P = EZD.player; P.pause();
    for (const f of [.25, .5, .75, 1]) {
      P.seek(P.end * f); await new Promise((r) => setTimeout(r, 60));
      document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} });
      const st = document.querySelector("#stage"), S = st.getBoundingClientRect();
      const T = [...st.querySelectorAll("*")].filter((e) => !e.closest("svg") && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && (() => { for (let q = e; q !== st; q = q.parentElement) { const c = getComputedStyle(q); if (+c.opacity < .15 || c.visibility === "hidden") return false; } return true; })());
      const B = T.map((e) => { const g = document.createRange(); g.selectNodeContents(e); let r = g.getBoundingClientRect(), l = r.left, t = r.top, R = r.right, b = r.bottom; let cut = false; for (let q = e; q !== st.parentElement; q = q.parentElement) if (/hidden|clip/.test(getComputedStyle(q).overflow)) { const k = q.getBoundingClientRect(); if (R > k.right + 2 || l < k.left - 2) cut = true; if (b > k.bottom + 2) cut = cut || !q.closest(".thread"); t = Math.max(t, k.top); b = Math.min(b, k.bottom); } return { e, l, t, r: R, b, cut }; }).filter((x) => x.b - x.t > 4);
      const n = (x) => x.e.textContent.trim().slice(0, 28);
      B.forEach((x) => { if (x.cut || x.r > S.right + 1) bad.push(`${p.id} ${f} CUT '${n(x)}'`); });
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue; if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 3 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 5) bad.push(`${p.id} ${f} HIT '${n(a)}' x '${n(b)}'`); }
    }
  }
  return { W: innerWidth, n: bad.length, bad: [...new Set(bad)].slice(0, 45) };
};
