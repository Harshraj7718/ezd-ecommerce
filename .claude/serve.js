// Local preview. Serves the website at http://localhost:4173 and passes account pages to the dashboards app on port 3000.
const http = require("http"), fs = require("fs"), path = require("path");
const repo = path.resolve(__dirname, ".."), site = path.join(repo, "frontend", "website");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".pdf": "application/pdf", ".md": "text/plain" };
const app = /^\/(sign-in|sign-up|check-email|forgot|new-password|code|account|builder|company|invite|join|auth|signed-out|api|_next|__nextjs[^/]*)(\/|\?|$)/;
const target = q => ({ host: "127.0.0.1", port: 3000, method: q.method, path: q.url, headers: { ...q.headers, host: "localhost:3000", "x-forwarded-host": q.headers.host, "x-forwarded-proto": "http" } });

http.createServer((q, r) => {
  // The account pages used to be under /dashboard
  if (/^\/dashboard(\/|\?|$)/.test(q.url)) { r.writeHead(302, { Location: q.url.replace("/dashboard", "/account") }); return r.end(); }
  if (app.test(q.url)) {
    const p = http.request(target(q), a => { r.writeHead(a.statusCode, a.headers); a.pipe(r); });
    p.on("error", () => { if (!r.headersSent) r.writeHead(502, { "Content-Type": "text/plain" }); r.end("The dashboards app is not running. Start it in frontend/dashboards with: npm run dev"); });
    return q.pipe(p);
  }
  let url; try { url = decodeURIComponent(q.url.split("?")[0]); } catch { r.writeHead(400); return r.end(); }
  const plans = url.startsWith("/plans/"), root = plans ? repo : site;
  let p = path.join(root, url); if (p.endsWith(path.sep)) p += "index.html";
  if (!p.startsWith((plans ? path.join(repo, "plans") : site) + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, b) => { const t = types[path.extname(p).toLowerCase()] || "application/octet-stream";
    r.writeHead(e ? 404 : 200, { "Content-Type": e || /text|svg/.test(t) ? (e ? "text/plain" : t) + "; charset=utf-8" : t, "Cache-Control": "no-store" }); r.end(e ? "Not found" : b); });
}).on("upgrade", (q, s, head) => {
  // Live reload of the dashboards while someone is editing them
  const p = http.request(target(q)); s.on("error", () => p.destroy());
  p.on("upgrade", (a, up, first) => { s.write("HTTP/1.1 101 Switching Protocols\r\n" + Object.entries(a.headers).map(([k, v]) => `${k}: ${v}\r\n`).join("") + "\r\n"); s.write(first); up.on("error", () => s.destroy()); up.pipe(s).pipe(up); });
  p.on("error", () => s.destroy()); p.end(head);
}).listen(4173, "127.0.0.1");
