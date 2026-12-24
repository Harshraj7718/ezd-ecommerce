/* test helper: finds overlapping, cut or too-small things on the page */
window.audit = () => {
  const W = document.documentElement.clientWidth, out = [];
  const skip = (e) => e.closest(".loader,.flyer,.sparks,.skip,.toast,.cursor,.streak,svg,[hidden],[aria-hidden=true],.stage,.dock,.chat");
  const vis = (e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.visibility !== "hidden" && c.display !== "none" && +c.opacity > .05 && r.width > 1 && r.height > 1; };
  const id = (e) => (e.closest("section,footer,header,nav")?.id || e.closest("section,footer,header,nav")?.className || "") + " > " + e.tagName.toLowerCase() + "." + (e.className?.baseVal ?? e.className) + " '" + e.textContent.trim().replace(/\s+/g, " ").slice(0, 34) + "'";
  const over = document.documentElement.scrollWidth - W;
  const scroller = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true; return false; };
  const texts = [...document.querySelectorAll("body *")].filter((e) => !skip(e) && vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
  const boxes = texts.map((e) => { const g = document.createRange(); g.selectNodeContents(e); const r = [...g.getClientRects()].filter((q) => q.width > 1); const y = scrollY; return { e, r: r.map((q) => ({ l: q.left, t: q.top + y, r: q.right, b: q.bottom + y })) }; });
  boxes.forEach(({ e, r }) => {
    if (!scroller(e) && r.some((q) => q.r > W + 1 || q.l < -1)) out.push("OFF SCREEN " + id(e));
    const c = getComputedStyle(e); if ((c.overflowX === "hidden" && e.scrollWidth > e.clientWidth + 1) || (c.overflowY === "hidden" && e.scrollHeight > e.clientHeight + 2)) out.push("CUT " + id(e));
    if (parseFloat(c.fontSize) < 12) out.push("SMALL " + c.fontSize + " " + id(e));
  });
  const fixed = (e) => { for (let p = e; p; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position)) return true; return false; };
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j]; if (a.e.contains(b.e) || b.e.contains(a.e) || fixed(a.e) !== fixed(b.e) || scroller(a.e) || scroller(b.e)) continue;
    if (a.r.some((p) => b.r.some((q) => Math.min(p.r, q.r) - Math.max(p.l, q.l) > 3 && Math.min(p.b, q.b) - Math.max(p.t, q.t) > 5))) out.push("OVERLAP " + id(a.e) + "  x  " + id(b.e));
  }
  [...document.querySelectorAll("button,a.btn,input,textarea,summary")].filter((e) => !skip(e) && vis(e)).forEach((e) => { const r = e.getBoundingClientRect(); if (Math.min(r.width, r.height) < 36 && e.type !== "range" && e.type !== "checkbox") out.push("SMALL TARGET " + Math.round(r.width) + "x" + Math.round(r.height) + " " + id(e)); });
  return { W, H: innerHeight, sideways: over, n: out.length, out: [...new Set(out)].slice(0, 40) };
};
