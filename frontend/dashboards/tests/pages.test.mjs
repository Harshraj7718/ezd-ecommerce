// Opens every dashboard as every role, the way a browser does. Needs the backend and "npm start" running.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import http from "node:http";
import { createServerClient } from "@supabase/ssr";
import { db, env, sql, person, signIn, team, sessionId } from "../../../backend/tests/helpers.mjs";

const hosts = { main: "localhost:3000", admin: "admin.localhost:3000", owner: "owner.localhost:3000", dev: "dev.localhost:3000" };
const open = (host, path, cookie = "") => new Promise((done, fail) => http.get({ host: "127.0.0.1", port: 3000, path, headers: { host: hosts[host], cookie } }, r => {
  let body = ""; r.setEncoding("utf8").on("data", d => body += d).on("end", () => done({ status: r.statusCode, to: r.headers.location, headers: r.headers, body }));
}).on("error", fail));

async function cookieOf(client) {
  const jar = {}, { access_token, refresh_token } = (await client.auth.getSession()).data.session;
  const c = createServerClient(env.API_URL, env.PUBLISHABLE_KEY, { cookies: { getAll: () => [], setAll: l => l.forEach(x => { if (x.value) jar[x.name] = x.value; }) } });
  const { error } = await c.auth.setSession({ access_token, refresh_token }); assert.equal(error, null);
  await new Promise(r => setTimeout(r, 50));
  return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ");
}

const p = {};
before(async () => {
  const plain = async (n, roles) => { const x = await person(n, roles), c = await signIn(x, "password"); return { ...x, c, cookie: await cookieOf(c) }; };
  const member = async (n, role) => { const x = await team(n, role); return { ...x, cookie: await cookieOf(x.c) }; };
  await Promise.all(Object.entries({ client: plain("Client", []), other: plain("Other", []), builder: plain("Builder", ["builder"]), admin: member("Admin", "admin"), owner: member("Owner", "super_admin"), dev: member("Dev", "developer") })
    .map(async ([k, v]) => { p[k] = await v; }));
  await sql("insert into public.builders (user_id, status, name, about, past_work, legal_name, id_number, bank_name, bank_account, bank_code, bank_ok, sent_at) values ($1, 'approved', 'Bright Bots', 'Chat', 'Links', 'Legal Person', 'ABCDE1234F', 'Legal Person', '000444555666', 'TEST0000001', true, now())", [p.builder.id]);
});
after(() => db.end());

const doors = { builder: ["main", "/builder", "Add your first agent"], admin: ["admin", "/", "Admin activity"], owner: ["owner", "/", "Last six months"], dev: ["dev", "/", "What everyone is doing"] };
for (const role of ["client", "builder", "admin", "owner", "dev"]) for (const [name, [host, path, inside]] of Object.entries(doors))
  test(`${role} ${role === name ? "can" : "cannot"} open the ${name} dashboard`, async () => {
    const r = await open(host, path, p[role].cookie);
    assert.equal(r.body.includes(inside), role === name, `${r.status} ${r.to ?? ""}`);
    // Only an account opened as a builder has the selling pages.
    if (role !== name && name === "builder") assert.equal(r.to, "/account"); else if (role !== name) assert.match(r.body, /This account cannot open this page/);
  });

test("the client dashboard shows only your own account", async () => {
  const named = n => sql("update public.businesses b set name = $2 from public.business_members m where m.business_id = b.id and m.user_id = $1", [p.client.id, n]);
  await named("Test shop"); const r = await open("main", "/account", p.client.cookie); await named("");
  assert.match(r.body, /Good (morning|afternoon|evening), Client/); assert.match(r.body, /Choose your first bot/); assert.match((await open("main", "/builder", p.builder.cookie)).body, /Good (morning|afternoon|evening), Builder/);
  assert.ok(!/Admin|Owner/.test(r.body));
});
test("a new client creates a profile first, and only once", async () => {
  const x = await person("Fresh"), c = await signIn(x, "password"), cookie = await cookieOf(c);
  assert.equal((await open("main", "/account", cookie)).to, "/sign-up/profile"); assert.match((await open("main", "/sign-up/profile", cookie)).body, /Create your agent buyer profile/);
  assert.match((await open("main", "/builder", cookie + "; side=builder")).body, /Create your agent seller profile/);
  assert.equal((await c.rpc("save_business", { p_name: "Fresh shop", p_social: "", p_website: "" })).error, null); assert.equal((await open("main", "/account", cookie)).status, 200);
  assert.equal((await open("main", "/sign-up/profile", cookie)).to, "/"); assert.equal((await open("main", "/sign-up/profile")).to, "/sign-in");
});
test("sign-in and sign-up ask client or builder, except on the way to a page and on team addresses", async () => {
  for (const page of ["/sign-in", "/sign-up"]) {
    assert.match((await open("main", page)).body, /Kind of account/); const b = (await open("main", `${page}?as=builder`)).body; assert.match(b, /name="as" value="builder"/); assert.match(b, /Sell the agents you build/);
    assert.doesNotMatch((await open("main", `${page}?next=/order/`)).body, /Kind of account/);
  }
  assert.doesNotMatch((await open("admin", "/admin-login?as=builder")).body, /Kind of account/);
  assert.equal((await open("main", "/sign-in?as=builder", p.client.cookie)).to, "/");
});
test("a visitor is sent to sign in", async () => {
  for (const [host, path] of [["main", "/account"], ["main", "/builder"], ["admin", "/"], ["owner", "/"], ["dev", "/"]]) {
    const r = await open(host, path); assert.equal(r.status, 307); assert.equal(r.to, "/sign-in");
  }
});
test("a team password without the phone code stops at the code page", async () => {
  for (const [who, host] of [["admin", "admin"], ["owner", "owner"], ["dev", "dev"]]) {
    const r = await open(host, "/", await cookieOf(await signIn(p[who], "password"))); assert.equal(r.to, "/code");
  }
});
test("team pages do not exist on the shop address, and shop pages do not exist on team addresses", async () => {
  for (const path of ["/admin", "/owner", "/dev"]) assert.equal((await open("main", path, p.owner.cookie)).status, 404);
  for (const host of ["admin", "owner", "dev"]) for (const path of ["/sign-up", "/account", "/builder", "/owner", "/admin", "/dev"]) assert.equal((await open(host, path, p.owner.cookie)).status, 404, host + path);
});
test("after a form is sent, the page still knows its team address", async () => {
  const r = await new Promise(done => http.get({ host: "127.0.0.1", port: 3000, path: "/", headers: { host: hosts.main, "x-forwarded-host": hosts.owner, cookie: p.owner.cookie } }, r => { let b = ""; r.on("data", d => b += d).on("end", () => done(b)); }));
  assert.match(r, /Last six months/);
});
test("a quiet team session is signed out", async () => {
  const x = await team("Quiet", "admin"), cookie = await cookieOf(x.c);
  await sql("update private.team_sessions set last_seen = now() - interval '31 minutes' where session_id = $1", [await sessionId(x.c)]);
  assert.equal((await open("admin", "/", cookie)).to, "/signed-out?why=time");
});
test("each team has its own login page, only on its own address", async () => {
  const pages = { owner: ["/super-admin-login", "Super admin sign-in"], admin: ["/admin-login", "Admin sign-in"], dev: ["/developer-login", "Core developer sign-in"] };
  for (const [host, [path, title]] of Object.entries(pages)) {
    const r = await open(host, path); assert.equal(r.status, 200); assert.ok(r.body.includes(title));
    const old = await open(host, "/sign-in?why=out"); assert.equal(old.status, 307); assert.equal(old.to, path + "?why=out");
    for (const other of ["main", ...Object.keys(pages)]) if (other !== host) assert.equal((await open(other, path)).status, 404, other + path);
  }
});
test("pages are hidden from search and cannot be framed", async () => {
  const r = await open("owner", "/super-admin-login");
  assert.match(r.headers["x-robots-tag"], /noindex/); assert.equal(r.headers["x-frame-options"], "DENY"); assert.match(r.headers["cache-control"], /no-store/);
});
test("a link cannot send someone to another site", async () => {
  for (const bad of ["//evil.test", "https://evil.test", "/\\evil.test", "javascript:alert(1)"]) assert.equal((await open("main", `/sign-in?next=${encodeURIComponent(bad)}`, p.client.cookie)).to, "/");
});
const send = (cookie, body, origin = "http://localhost:3000") => new Promise((done, fail) => { const q = http.request({ host: "127.0.0.1", port: 3000, path: "/api/order", method: "POST", headers: { host: hosts.main, cookie, "content-type": "application/json", ...(origin && { origin }) } }, r => { let b = ""; r.on("data", d => b += d).on("end", () => done({ status: r.statusCode, ...JSON.parse(b) })); }); q.on("error", fail).end(JSON.stringify(body)); });
test("an order from the website shows on every client page, and only to its owner", async () => {
  const { id } = await send(p.client.cookie, { bots: ["order-taking"], note: "Evenings", business: "Spice Route" }); assert.ok(id);
  await sql("update public.orders set stage = 2, price = 30001, days = 10, scope = 'All', accepted_at = now() where id = $1", [id]);
  const [pay] = await sql("insert into public.payments (order_id, half, amount) values ($1, 1, 15001) returning id", [id]);
  const [file] = await sql("insert into public.order_files (order_id, label) values ($1, 'Menu card') returning id", [id]);
  const { data: ticket } = await p.client.c.rpc("open_ticket", { p_title: "My bill", p_text: "Where?" });
  for (const [path, text] of [["", /We need a file from you/], ["/orders", new RegExp(`EZ-${id}\\b`)], [`/orders/${id}`, /Evenings/], ["/payments", /15,001/], [`/payments/${pay.id}`, /Payment receipt/], ["/files", /Menu card/], ["/help", /My bill/], [`/help/${ticket}`, /Where\?/], ["/profile", /Spice Route/]]) {
    const mine = await open("main", "/account" + path, p.client.cookie); assert.equal(mine.status, 200, path); assert.match(mine.body, text);
    const other = await open("main", "/account" + path, p.other.cookie); assert.doesNotMatch(other.body, text, path); if (/\d$/.test(path)) assert.match(other.body, /Page not found/);
  }
  assert.equal((await open("main", `/account/files/${file.id}`, p.other.cookie)).status, 404);
  for (const path of ["/orders", "/payments", "/files", "/help", "/profile"]) assert.equal((await open("main", "/account" + path)).to, "/sign-in");
});
test("orders are taken only from our own website and only after sign-in", async () => {
  const body = { bots: ["order-taking"] };
  assert.equal((await send(p.client.cookie, body, "https://evil.test")).status, 403); assert.equal((await send(p.client.cookie, body, null)).status, 403);
  assert.equal((await send("", body)).status, 401); assert.equal((await send(p.client.cookie, { bots: "x" })).status, 400); assert.equal((await send(p.client.cookie, { bots: ["ugc-ads"] })).status, 400);
});
test("the website learns the name and the account menu, and nothing else", async () => {
  const me = async cookie => JSON.parse((await open("main", "/api/me", cookie)).body), names = m => m.menu.map(l => l.name).join();
  const client = await me(p.client.cookie), builder = await me(p.builder.cookie); assert.deepEqual(Object.keys(client), ["name", "seller", "menu", "news"]); assert.equal(client.name, "Client"); assert.equal(builder.name, "Builder");
  const buying = "Your account,Orders,Payments,Files,Business profile,Help", selling = "Overview,Earnings,Agent seller profile,Help";
  assert.equal(names(client), buying); assert.equal(client.seller, false); assert.equal(names(builder), selling); assert.equal(builder.seller, true); assert.equal(names(await me(p.client.cookie + "; side=builder")), "Agent seller application,Help");
  assert.deepEqual(client.news, { unread: 0, list: [] }); assert.deepEqual(await me(), { name: null });
});
test("account pages are pages of the shop, and team pages are not", async () => {
  for (const [path, cookie] of [["/account/help", p.client.cookie], ["/builder", p.builder.cookie]]) { const { body } = await open("main", path, cookie);
    for (const part of [/action="\/bots\/"/, /href="\/restaurants\/"/, /class="foot"/, /action="\/api\/sign-out"/]) assert.match(body, part, path); }
  assert.doesNotMatch((await open("admin", "/", p.admin.cookie)).body, /class="(shop|foot)"/);
});
test("a client account has no selling part and a builder account has no buying part", async () => {
  for (const path of ["", "/orders", "/orders/1", "/payments", "/payments/1", "/files", "/profile", "/agents", "/agents/1"]) assert.equal((await open("main", "/account" + path, p.builder.cookie)).to, "/builder", path);
  for (const path of ["", "/earnings", "/profile", "/agents/1", "/agents/1/preview"]) assert.equal((await open("main", "/builder" + path, p.other.cookie)).to, "/account", path);
  const buyer = (await open("main", "/account/help", p.other.cookie)).body, seller = (await open("main", "/account/help", p.builder.cookie)).body, home = (await open("main", "/builder", p.builder.cookie)).body;
  assert.doesNotMatch(buyer, /href="\/builder/); assert.match(buyer, /href="\/order\/"/); for (const page of [seller, home]) { assert.doesNotMatch(page, /href="\/(order\/|account\/(orders|payments|files|profile))"/); assert.match(page, /href="\/builder\/earnings"/); }
  const r = await send(p.builder.cookie, { bots: ["order-taking"] }); assert.equal(r.status, 403); assert.match(r.error, /agent seller account/);
});
test("signing out works only from our own website, and ends the session", async () => {
  const x = await person("Leaver"), cookie = await cookieOf(await signIn(x, "password")), out = origin => fetch("http://localhost:3000/api/sign-out", { method: "POST", redirect: "manual", headers: { cookie, ...(origin && { origin }) } });
  for (const bad of ["https://evil.test", "", "null"]) assert.equal((await out(bad)).status, 403); assert.equal((await open("main", "/account/help", cookie)).status, 200);
  const r = await out("http://localhost:3000"); assert.equal(r.status, 303); assert.equal(r.headers.get("location"), "/"); assert.match(r.headers.get("set-cookie"), /auth-token[^;]*=;/); assert.equal((await open("main", "/account/help", cookie)).to, "/sign-in");
});
test("admin pages show client orders to admins and to nobody else", async () => {
  const { id } = await send(p.client.cookie, { bots: ["order-taking"], note: "Two branches" }), rpc = async (f, a) => { const { data, error } = await p.client.c.rpc(f, a); assert.equal(error, null, f); return data; };
  await sql("update public.orders set stage = 2, price = 40000, days = 10, scope = 'All', accepted_at = now() where id = $1", [id]);
  const [pay] = await sql("insert into public.payments (order_id, half, amount) values ($1, 1, 20000) returning id", [id]);
  const [{ business_id }] = await sql("select business_id from public.orders where id = $1", [id]), ticket = await rpc("open_ticket", { p_title: "Wrong hours", p_text: "It says eight" });
  await rpc("ask_refund", { p_payment: pay.id, p_amount: 20000, p_why: "Shop closed down" });
  for (const [path, text] of [["/orders", /Order-taking Agent/], [`/orders?q=EZ-${id}`, new RegExp(`/orders/${id}"`)], [`/orders/${id}`, /Two branches/], ["/tickets", /Wrong hours/], [`/tickets/${ticket}`, /It says eight/], ["/refunds", /Shop closed down/], ["/clients", /Client/], [`/clients/${business_id}`, /Social media/], ["/shop", /Take off sale/]]) {
    const r = await open("admin", path, p.admin.cookie); assert.equal(r.status, 200, path); assert.match(r.body, text, path);
    for (const who of ["client", "dev", "builder"]) { const no = await open("admin", path, p[who].cookie); assert.match(no.body, /This account cannot open this page/); assert.doesNotMatch(no.body, /Two branches|It says eight|Shop closed down|Social media|Take off sale/, who + path); }
    assert.equal((await open("admin", path)).to, "/sign-in"); assert.equal((await open("main", "/admin" + path, p.admin.cookie)).status, 404);
  }
  assert.match((await open("admin", "/refunds", p.admin.cookie)).body, /A super admin decides</); assert.match((await open("owner", "/money", p.owner.cookie)).body, /Shop closed down/);
  for (const path of ["/orders/999999", "/tickets/x", "/clients/x"]) assert.match((await open("admin", path, p.admin.cookie)).body, /Page not found/);
  assert.equal((await open("admin", "/files/00000000-0000-0000-0000-000000000000", p.admin.cookie)).status, 404);
});
test("builder pages, the shop and admin checks show the right things to the right people", async () => {
  const rpc = async (who, f, a) => { const { data, error } = await p[who].c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; }, name = `Night Desk ${Date.now()}`;
  const text = { name, business: "shop", line: "Replies at night", what: "Answers every message", demo: "https://demo.example/", before: "Slow", after: "Fast", need: "Your price list", tools: "WhatsApp", data: "Orders", fails: "A person takes over", price: 40000, days: 10, running: 0 };
  const [id] = await rpc("builder", "new_agents", { p_names: ["New"] }); await rpc("builder", "save_agent", { p_agent: id, p_draft: text });
  for (const path of [`/builder/agents/${id}`, `/builder/agents/${id}/preview`]) { assert.match((await open("main", path, p.builder.cookie)).body, /Your price list/); assert.equal((await open("main", path, p.client.cookie)).to, "/account"); }
  assert.match((await open("main", `/account/agents/${id}`, p.client.cookie)).body, /Page not found/); await rpc("builder", "send_agent", { p_agent: id });
  const secret = /Your price list|Legal Person|ABCDE1234F|Agent details<|Bank account</;
  for (const [path, see] of [["/builders", /Night Desk/], [`/agents/${id}`, /Your price list/], [`/builders/${p.builder.id}`, /ABCDE1234F/], ["/payouts", /Ready to prepare/]]) {
    const r = await open("admin", path, p.admin.cookie); assert.equal(r.status, 200, path); assert.match(r.body, see); assert.equal(r.body.match(/.{0,160}000444555666.{0,60}/)?.[0], undefined, path);
    for (const who of ["client", "builder", "dev"]) assert.doesNotMatch((await open("admin", path, p[who].cookie)).body, secret, who + path);
  }
  const { error } = await p.admin.c.rpc("decide_agent", { p_agent: id, p_version: 1, p_decision: "approve", p_checks: ["demo", "tested", "asks", "says_ai", "data", "off_switch", "cost", "honest"] }); assert.equal(error, null);
  for (const path of ["/account/agents", `/account/agents/${id}`]) { assert.match((await open("main", path, p.client.cookie)).body, /Night Desk/); assert.equal((await open("main", path)).to, "/sign-in"); }
  const order = await rpc("client", "place_order", { p_bots: [`ag-${id}`] }); assert.match((await open("main", "/builder/earnings", p.builder.cookie)).body, new RegExp(`EZ-(<!-- -->)?${order}`));
  assert.match((await open("admin", `/orders/${order}`, p.admin.cookie)).body, /Our commission/); assert.match((await open("main", `/account/orders/${order}`, p.client.cookie)).body, /Night Desk/); assert.doesNotMatch((await open("main", `/account/orders/${order}`, p.client.cookie)).body, /commission/i);
  for (const path of ["/builder/earnings", "/builder/profile"]) { assert.doesNotMatch((await open("main", path, p.builder.cookie)).body, /000444555666/); assert.equal((await open("main", path, p.client.cookie)).to, "/account"); assert.equal((await open("main", path)).to, "/sign-in"); }
  assert.equal((await open("admin", `/papers/${p.builder.id}`, p.admin.cookie)).status, 404);
});
test("a buyer says no to a quote, and the team sees why", async () => {
  const rpc = async (who, f, a) => { const { data, error } = await p[who].c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; }, o = await rpc("client", "place_order", { p_bots: ["order-taking"] }), page = async () => (await open("main", `/account/orders/${o}`, p.client.cookie)).body;
  assert.doesNotMatch(await page(), /No, thank you/); await rpc("admin", "send_quote", { p_order: o, p_price: 9000, p_days: 5, p_scope: "All" }); let b = await page(); assert.match(b, /No, thank you/); assert.match(b, /The price is too high/);
  await rpc("client", "decline_quote", { p_order: o, p_price: 9000, p_cause: "someone_else", p_text: "My cousin builds it" }); b = await page(); assert.match(b, /You said no to this quote/); assert.doesNotMatch(b, /No, thank you/);
  b = (await open("admin", `/orders/${o}`, p.admin.cookie)).body; assert.match(b, /The buyer said no to the quote/); assert.match(b, /My cousin builds it/); assert.match((await open("admin", "/", p.admin.cookie)).body, /Why buyers said no to a quote/);
  assert.match((await open("admin", "/notifications", p.admin.cookie)).body, new RegExp(`said no to the quote for EZ-${o}`)); assert.match((await open("owner", "/", p.owner.cookie)).body, /Why buyers said no/);
});
test("the super admin sees all numbers, and a strike shows only to the person", async () => {
  const x = await team("Warned", "developer"), cookie = await cookieOf(x.c), why = "Late three times"; assert.equal((await p.owner.c.rpc("send_strike", { p_user: x.id, p_reason: why })).error, null);
  const home = (await open("owner", "/", p.owner.cookie)).body; for (const see of ["Website visits this month", "Agents being built", "Agents delivered", "Buyers who did not accept our quote", "Core developers here today", "Why buyers want their money back", "Quotes not accepted", "Team and strikes"]) assert.ok(home.includes(see), see);
  const page = (await open("owner", "/team", p.owner.cookie)).body; assert.match(page, /Send the strike/); assert.ok(page.includes(why)); assert.ok((await open("dev", "/", cookie)).body.includes(why)); assert.ok((await open("dev", `/developers/${x.id}`, cookie)).body.includes(why));
  for (const [host, who] of [["dev", "dev"], ["admin", "admin"]]) for (const path of ["/", "/developers", `/developers/${x.id}`, "/notifications"]) assert.ok(!(await open(host, path, p[who].cookie)).body.includes(why), host + path);
  const visit = (origin, body) => fetch("http://localhost:3000/api/visit", { method: "POST", headers: { "content-type": "application/json", ...(origin && { origin }) }, body }).then(r => r.status);
  assert.equal(await visit("http://localhost:3000", '{"fresh":true}'), 204); assert.equal(await visit("http://localhost:3000", '{"fresh":1}'), 400); assert.equal(await visit("https://other.example", '{"fresh":true}'), 403); assert.equal(await visit(null, '{"fresh":true}'), 403);
});
test("super admin pages open for super admins only, and work limits hide the rest of Admin", async () => {
  const pages = { "/": /Waiting for you/, "/money": /Payouts to approve/, "/team": /People with access/, "/accounts": /Blocked accounts/, "/appeals": /To decide|Decided/, "/settings": /Money rules/, "/activity": /Newest first/, "/activity?area=owner": /Newest first/, "/activity?area=x&before=y": /Newest first/ };
  for (const [path, see] of Object.entries(pages)) {
    const r = await open("owner", path, p.owner.cookie); assert.equal(r.status, 200, path); assert.match(r.body, see, path); assert.equal((await open("owner", path)).to, "/sign-in");
    for (const who of ["client", "builder", "admin", "dev"]) { const b = (await open("owner", path, p[who].cookie)).body; assert.doesNotMatch(b, see, who + path); assert.match(b, /This account cannot open this page/); }
  }
  const x = await team("Support only", "admin"), cookie = await cookieOf(x.c); assert.equal((await p.owner.c.rpc("set_powers", { p_user: x.id, p_powers: ["support"] })).error, null);
  const today = (await open("admin", "/", cookie)).body; assert.match(today, /Tickets to answer/); assert.doesNotMatch(today, /Quotes to send|href="\/orders"|href="\/payouts"/); assert.match((await open("admin", "/tickets", cookie)).body, /<h1>Tickets/); assert.equal((await open("admin", "/clients", cookie)).status, 200);
  for (const path of ["/orders", "/builders", "/payouts", "/refunds", "/shop"]) assert.match((await open("admin", path, cookie)).body, /not part of your work/, path); assert.equal((await open("admin", `/papers/${p.builder.id}`, cookie)).status, 404);
});
test("a rejected builder sees the reason and one chance to ask again", async () => {
  const x = await person("Turned down"), c = await signIn(x, "password"), cookie = await cookieOf(c), see = async () => (await open("main", "/builder", cookie)).body;
  await sql("insert into public.builders (user_id, status, name, about, past_work, legal_name, id_number, bank_name, bank_account, bank_code, answer, decided_by) values ($1, 'rejected', 'Small Studio', 'Chat', 'Links', 'Legal Person', 'ABCDE1234F', 'Legal Person', '000444555666', 'TEST0000001', 'Links do not open', $2)", [x.id, p.admin.id]);
  assert.match(await see(), /Links do not open/); assert.match(await see(), /Ask to look again/); assert.equal((await c.rpc("send_appeal", { p_text: "They open now" })).error, null); assert.doesNotMatch(await see(), /Ask to look again/); assert.match(await see(), /looking at it again/);
  const r = (await open("owner", "/appeals", p.owner.cookie)).body; assert.match(r, /They open now/); assert.match(r, /Links do not open/); assert.doesNotMatch(r, /ABCDE1234F|000444555666/);
});
test("terms, policy and contact open for everyone, and Help links to them", async () => {
  for (const [path, see] of [["terms", /Orders and quotes/], ["policy", /How we protect it/], ["contact", /Ask our team/], ["payments", /How you pay/]]) for (const cookie of ["", p.client.cookie, p.builder.cookie]) { const r = await open("main", `/company/${path}`, cookie); assert.equal(r.status, 200, path); assert.match(r.body, see); assert.equal(/class="shop"/.test(r.body), !!cookie); }
  for (const cookie of [p.client.cookie, p.builder.cookie]) { const { body } = await open("main", "/account/help", cookie); for (const path of ["terms", "policy", "contact", "payments"]) assert.match(body, new RegExp(`href="/company/${path}"`)); }
});
test("a super admin finds the contact form in Settings, others do not", async () => {
  const { body } = await open("owner", "/settings", p.owner.cookie); for (const see of [/Contact details/, /name="email"/, /name="phone"/, /name="address"/]) assert.match(body, see);
  for (const who of ["client", "admin", "dev"]) assert.doesNotMatch((await open("owner", "/settings", p[who].cookie)).body, /Save contact details/);
});
test("the bell shows your own news and opening it marks them as read", async () => {
  await sql("insert into public.notifications (user_id, body, href) values ($1, 'Bell for one', '/account/orders')", [p.other.id]); const get = c => open("main", "/api/news", c);
  const mine = JSON.parse((await get(p.other.cookie)).body), page = (await open("main", "/account/help", p.other.cookie)).body; assert.equal(mine.unread, 1); assert.match(page, /Bell for one/); assert.match(page, /Notifications, 1 new/); assert.doesNotMatch((await get(p.client.cookie)).body, /Bell for one/); assert.equal((await get("")).status, 401);
  const post = (cookie, origin, body = { upto: mine.list[0].id }) => fetch("http://localhost:3000/api/news", { method: "POST", headers: { cookie, "content-type": "application/json", ...(origin && { origin }) }, body: JSON.stringify(body) }).then(r => r.status), here = "http://localhost:3000";
  assert.equal(await post(p.other.cookie, "https://evil.test"), 403); assert.equal(await post(p.other.cookie, ""), 403); assert.equal(await post(p.other.cookie, here, { upto: "x" }), 400); assert.equal(await post("", here), 401); assert.equal(await post(p.other.cookie, here), 204); assert.equal(JSON.parse((await get(p.other.cookie)).body).unread, 0);
});
test("a builder's overview has the numbers, and portfolio files download for the team only", async () => {
  const x = await person("Overview", ["builder"]), c = await signIn(x, "password"), cookie = await cookieOf(c); await sql("insert into public.builders (user_id, status, name, about, country, id_kind, legal_name, id_number, bank_name, bank_account, bank_code, bank_ok, sent_at) values ($1, 'approved', 'World Bots', 'Chat', 'AE', 'national_id', 'Far Person', '784-1990-1', 'Far Person', 'AE070331234567890123456', 'BOMLAEAD', true, now())", [x.id]);
  assert.equal((await c.rpc("new_agents", { p_names: ["Alpha desk", "Beta desk"] })).error, null); const home = (await open("main", "/builder", cookie)).body; for (const see of [/Agents sold/, /Paid orders each month/, /Agent details/, /Alpha desk/, /Beta desk/, /Add another row/]) assert.match(home, see);
  const { data: id } = await c.rpc("start_work_file", { p_name: "plan.txt" }); assert.equal((await c.storage.from("builder-work").upload(`${x.id}/${id}`, new Blob(["hi"]), { contentType: "text/html" })).error, null); assert.equal((await c.rpc("finish_work_file", { p_file: id })).error, null);
  const seen = (await open("admin", `/builders/${x.id}`, p.admin.cookie)).body; for (const see of [/United Arab Emirates/, /Emirates ID/, /SWIFT code/, /plan\.txt/]) assert.match(seen, see);
  for (const host of ["admin", "owner"]) { const r = await open(host, `/work/${x.id}/${id}`, p[host].cookie); assert.equal(r.status, 307); assert.match((await fetch(r.to)).headers.get("content-disposition"), /attachment/); }
  for (const who of ["client", "dev", "builder"]) assert.equal((await open("admin", `/work/${x.id}/${id}`, p[who].cookie)).status, 404);
});
const report = (host, body, headers = {}) => new Promise((done, fail) => { const text = JSON.stringify(body), r = http.request({ host: "127.0.0.1", port: 3000, path: "/api/problem", method: "POST", headers: { host: hosts[host], origin: `http://${hosts[host]}`, "content-type": "application/json", "content-length": Buffer.byteLength(text), ...headers } }, x => { x.resume(); done(x.statusCode); }); r.on("error", fail); r.end(text); });
test("the workspace opens for all three team roles and nobody else", async () => {
  const { data: work } = await p.admin.c.rpc("raise_work", { p_type: "custom", p_kind: "Access", p_title: "Give the new developer a login", p_details: "Before Monday", p_project: null, p_assignee: p.dev.id, p_urgent: true, p_due: null }), { data: list } = await p.dev.c.rpc("team_projects"), site = list.find(x => x.is_platform);
  const pages = { "/projects": /Showing errors/, "/projects?show=live": /Showing errors/, [`/projects/${site.id}`]: /Open the code on GitHub/, "/board": /Give the new developer a login/, "/board?for=me&type=custom": /Drag a ticket/, "/board/new": /What is it\?/, [`/board/${work}`]: /Screenshot as proof/, "/developers": /Who did what/, [`/developers/${p.dev.id}`]: /What Dev did/, "/chat": /Choose a chat/, "/chat/all": /Message to Everyone/, [`/chat/p${site.id}`]: /Open the project/, "/notifications": /Newest first/ }, hosts = ["dev", "admin", "owner"];
  await Promise.all(Object.entries(pages).map(async ([path, see]) => {
    for (const h of hosts) { const r = await open(h, path, p[h].cookie); assert.equal(r.status, 200, h + path); assert.match(r.body, see, h + path); assert.equal((await open(h, path)).to, "/sign-in"); }
    for (const who of ["client", "builder", "owner"]) { const b = (await open("dev", path, p[who].cookie)).body; assert.doesNotMatch(b, see, who + path); assert.match(b, /This account cannot open this page/); }
  }));
  const t = (await open("dev", `/board/${work}`, p.dev.cookie)).body.replace(/<!-- -->/g, ""); for (const see of [/Raised by<\/dt><dd>Admin/, /Access/, /Before Monday/, /Urgent/]) assert.match(t, see); assert.match((await open("dev", "/", p.dev.cookie)).body, /Give the new developer a login/); assert.match((await open("dev", "/notifications", p.dev.cookie)).body, /New ticket DEV-/);
  for (const path of ["/errors", "/releases", "/backups", "/reports", "/activity", "/board/999999999", "/board/x", "/projects/x", "/chat/x", "/developers/x", "/board/new?error=999999999"]) assert.match((await open("dev", path, p.dev.cookie)).body, /404|not found|does not exist/i, path);
  assert.doesNotMatch((await open("dev", "/projects", p.dev.cookie)).body, /Add a project by hand/); assert.match((await open("owner", "/projects", p.owner.cookie)).body, /Add a project by hand/);
});
test("country names never come from browser code", () => {
  for (const f of ["app/builder/client.tsx", "app/dev/client.tsx"]) assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"), /COUNTRIES|countryName/, `${f}: the browser spells some countries differently from the server, which breaks the page`);
});
test("a new core developer fills in the profile first, and every overview has the graphs", async () => {
  const x = await person("Omar New", ["developer"]), c = await signIn(x); await c.rpc("touch_team_session"); const cookie = await cookieOf(c);
  for (const path of ["/", "/projects", "/board", "/board/new", "/chat/all", "/developers", "/notifications"]) { const r = await open("dev", path, cookie); assert.ok(r.to === "/profile" || r.body.includes("/profile"), path); assert.doesNotMatch(r.body, /Showing errors|Drag a ticket|What everyone is doing|Who did what/, path); }
  let r = await open("dev", "/profile", cookie); assert.equal(r.status, 200); assert.match(r.body, /Complete your profile/); assert.match(r.body, /Save and start work/); assert.doesNotMatch(r.body, /href="\/board"/); assert.equal((await open("dev", "/api/team/chat?room=all&after=0", cookie)).body.includes("Good work"), false);
  const { data: id, error } = await c.rpc("save_staff", { p_name: "Omar New", p_email: x.email, p_country: "IN", p_bank_name: "Omar New", p_account: "998877665544", p_bank_code: "HDFC0001234" }); assert.equal(error, null);
  r = await open("dev", "/profile?new=1", cookie); assert.ok(r.body.includes(id)); assert.match(r.body, /You can start work now/); assert.doesNotMatch(r.body, /998877665544/); assert.match((await open("dev", "/", cookie)).body, /What everyone is doing/);
  const [admin, owner, dev] = await Promise.all(["admin", "owner", "dev"].map(async h => (await open(h, `/developers/${x.id}`, p[h].cookie)).body)); assert.match(admin, /ending 5544/); assert.doesNotMatch(admin, /998877665544/); assert.match(owner, /998877665544/); assert.ok(dev.includes(id)); assert.doesNotMatch(dev, /5544|Name on the bank account/);
  for (const h of ["admin", "owner"]) assert.doesNotMatch((await open(h, "/profile", p[h].cookie)).body, /Employee ID/);
  for (const h of ["dev", "admin", "owner"]) { const b = (await open(h, "/", p[h].cookie)).body; for (const see of ["Tickets each week", "Open errors by type", "Tickets of each person", "Projects"]) assert.ok(b.includes(see), h + see); } assert.match((await open("owner", "/", p.owner.cookie)).body, /Money received/); assert.match((await open("admin", "/", p.admin.cookie)).body, /Orders by step/);
});
test("the team page can open a login with a password", async () => { const b = (await open("owner", "/team", p.owner.cookie)).body; for (const see of ["Create the login", "Make one for me", "Set new password", "Send an invite link instead"]) assert.ok(b.includes(see), see); assert.equal((await open("dev", "/new-password", p.dev.cookie)).status, 200); });
test("chat messages and proof load only for the team", async () => {
  await p.owner.c.rpc("say_chat", { p_room: "all", p_text: "Good work today" }); const ask = (host, who, q = "room=all&after=0") => open(host, `/api/team/chat?${q}`, p[who]?.cookie);
  for (const h of ["dev", "admin", "owner"]) { const r = await ask(h, h); assert.equal(r.status, 200); assert.ok(JSON.parse(r.body).some(m => m.body === "Good work today" && m.by === "Owner" && m.when)); } for (const who of ["client", "builder", "nobody"]) assert.equal((await ask("dev", who)).status, 401); assert.equal((await ask("dev", "dev", "room=x&after=0")).status, 400); assert.equal((await ask("dev", "dev", `room=u${p.client.id}&after=0`)).status, 404);
  const { data: work } = await p.dev.c.rpc("raise_work", { p_type: "custom", p_kind: "Test", p_title: "Proof", p_details: "", p_project: null, p_assignee: null, p_urgent: false, p_due: null }), { data: id } = await p.dev.c.rpc("start_proof", { p_work: work, p_name: "a.png" }); await p.dev.c.storage.from("work-proof").upload(`${work}/${id}`, new Blob(["x"], { type: "image/png" }), { contentType: "image/png" }); assert.equal((await p.dev.c.rpc("close_work", { p_work: work, p_note: "Ok", p_link: "", p_files: [id] })).error, null);
  for (const h of ["dev", "admin", "owner"]) { const r = await open(h, `/proof/${id}`, p[h].cookie); assert.equal(r.status, 307); assert.equal((await fetch(r.to)).headers.get("content-type"), "image/png"); } for (const who of ["client", "builder", "nobody"]) assert.equal((await open("dev", `/proof/${id}`, p[who]?.cookie)).status, 404);
});
test("browser errors are recorded from our own pages and signed-in people only, without personal details", async () => {
  const w = "browser" + Math.random().toString(36).replace(/[^a-z]/g, ""), body = { message: `${w} for asha@shop.example`, page: "/orders/77" }, cookie = p.dev.cookie;
  assert.equal(await report("dev", body), 401); assert.equal(await report("dev", body, { cookie, origin: "https://other.example" }), 403); assert.equal(await report("dev", { message: "x".repeat(6000), page: "/" }, { cookie }), 413); assert.equal(await report("dev", { page: 1 }, { cookie }), 400);
  assert.equal(await report("dev", body, { cookie }), 204); assert.equal(await report("main", body, { cookie: p.client.cookie }), 204);
  const l = (await p.dev.c.rpc("list_errors")).data.filter(e => e.message.includes(w)); assert.deepEqual(l.map(e => e.page).sort(), ["/dev/orders/[id]", "/orders/[id]"]); assert.ok(l.every(e => e.message === `${w} for [email]`));
  const site = (await p.dev.c.rpc("team_projects")).data.find(x => x.is_platform), r = (await open("dev", `/projects/${site.id}`, cookie)).body; assert.ok(r.includes(w)); assert.match(r, /Make a ticket/); assert.doesNotMatch(r, /asha@shop/); assert.ok((await open("dev", `/board/new?error=${l[0].id}`, cookie)).body.includes(w));
});

test("approvals, groups, workload and the shop form show to the right people", async () => {
  const w = "Night desk " + Math.random().toString(36).slice(2, 8), ok = async (c, f, a) => { const { data, error } = await c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
  const clean = async (host, path, cookie) => { const r = await open(host, path, cookie); return { ...r, body: r.body.replace(/<!-- -->/g, "") }; };
  const project = await ok(p.admin.c, "save_project", { p_name: w, p_about: "", p_lead: null }), group = await ok(p.admin.c, "save_group", { p_name: `Team ${w}`, p_people: [p.dev.id] }); await ok(p.admin.c, "give_project", { p_project: project, p_group: group });
  await ok(p.dev.c, "move_project", { p_project: project, p_from: "building", p_to: "live" }); await ok(p.dev.c, "link_project", { p_project: project, p_repo: "github.com/a/b", p_live: "" });
  assert.match((await clean("dev", `/projects/${project}`, p.dev.cookie)).body, /Ask for approval/); assert.doesNotMatch((await clean("dev", `/projects/${project}`, p.dev.cookie)).body, /Mark as completed/); await ok(p.dev.c, "ask_project", { p_project: project });
  for (const h of ["admin", "owner"]) { const k = p[h].cookie, home = (await clean(h, "/", k)).body, list = await clean(h, "/approvals", k); for (const see of [/Who is working on what/, /No project yet/, /Work waiting for your approval/, /Projects of each developer/]) assert.match(home, see); assert.equal(list.status, 200); assert.ok(list.body.includes(w)); assert.match(list.body, /Approve as done/); assert.match((await clean(h, `/projects/${project}`, k)).body, /Waiting for your approval/); const devs = (await clean(h, "/developers", k)).body; assert.ok(devs.includes(`Team ${w}`)); assert.match(devs, /Make a group/); }
  const mine = (await clean("dev", "/developers", p.dev.cookie)).body; assert.ok(mine.includes(`Team ${w}`)); assert.doesNotMatch(mine, /Make a group|Delete the group/); assert.match((await clean("dev", "/approvals", p.dev.cookie)).body, /404|not found|does not exist/i); assert.match((await clean("dev", `/projects/${project}`, p.dev.cookie)).body, /Waiting for approval/);
  const bot = await ok(p.admin.c, "save_shop_agent", { p_data: { name: w, business: "shop", line: "Replies at night", what: "Answers", before: "Slow", after: "Fast", need: "A list", tools: "WhatsApp", data: "Orders", fails: "A person", price: 40000, days: 10, running: 0 } });
  assert.match((await clean("admin", "/shop", p.admin.cookie)).body, /Add an agent/); assert.match((await clean("admin", "/shop/new", p.admin.cookie)).body, /Add to the shop/); assert.ok((await clean("admin", `/shop/${bot}`, p.admin.cookie)).body.includes("What agent buyers see")); assert.match((await clean("admin", "/shop/order-taking", p.admin.cookie)).body, /404|not found|does not exist/i);
  const site = await open("main", "/api/agents"); assert.equal(site.status, 200); assert.equal(JSON.parse(site.body).find(b => b.id === bot).name, w); assert.doesNotMatch(site.body, /seller|orders"/);
  assert.ok((await clean("main", "/account/agents", p.client.cookie)).body.includes(w)); assert.match((await clean("main", `/account/agents/${bot}`, p.client.cookie)).body, /Made by EzyDhandha/);
});

test("every dashboard shows the person's own company card with their designation", async () => {
  for (const [who, host, path, job] of [["client", "main", "/account", "Agent buyer"], ["builder", "main", "/builder", "Agent seller"], ["admin", "admin", "/", "Admin"], ["owner", "owner", "/", "Super admin"], ["dev", "dev", "/", "Core developer"], ["dev", "dev", "/profile", "Core developer"], ["builder", "main", "/builder/profile", "Agent seller"]]) {
    const b = (await open(host, path, p[who].cookie)).body, card = b.match(/<article class="badge".*?<\/article>/s)?.[0] ?? ""; assert.ok(card, `${who} ${path}`);
    assert.ok(card.replace(/<wbr\/>|<!-- -->/g, "").includes(p[who].email), who); assert.ok(card.includes(`<b>${job}</b>`), job); assert.match(card, /EZY-[A-Z]+-\w+/); assert.match(card, /Account opened/); assert.match(card, /EzyDhandha logo/); assert.match(card, /class="side-name"[^>]*><text[^>]*>[^<]+<\/text>/);
  }
});
test("every sign-up and profile form asks for country, gender and age", async () => {
  const asks = (r, more = []) => { assert.equal(r.status, 200); for (const n of ["country", "gender", "age", ...more]) assert.match(r.body, new RegExp(`name="${n}"`), n); }, x = await person("Asked"), cookie = await cookieOf(await signIn(x, "password"));
  asks(await open("main", "/sign-up")); asks(await open("main", "/sign-up?as=builder")); asks(await open("main", "/sign-up/profile", cookie)); asks(await open("main", "/builder", cookie + "; side=builder"));
  asks(await open("dev", "/profile", p.dev.cookie)); for (const [h, w] of [["admin", p.admin], ["owner", p.owner]]) asks(await open(h, "/my-details", w.cookie));
  const seller = await open("main", "/builder/profile", p.builder.cookie); asks({ ...seller, body: seller.body + 'name="country"' }); assert.match(seller.body, /details we use to pay you/);
  assert.equal((await open("admin", "/my-details")).to, "/sign-in");
});
test("the form starts with the country the visit comes from", async () => {
  const at = code => new Promise(done => http.get({ host: "127.0.0.1", port: 3000, path: "/sign-up", headers: { host: hosts.main, "x-vercel-ip-country": code } }, r => { let b = ""; r.on("data", d => b += d).on("end", () => done(b)); }));
  assert.match(await at("NZ"), /<option value="NZ" selected="">New Zealand/); assert.match(await at("<b>"), /<option value="" selected="">Choose your country/);
});
test("the super admin sees people by country, and nobody else does", async () => {
  const r = await open("owner", "/", p.owner.cookie); assert.match(r.body, /People by country/); assert.match(r.body, /Where our people are/); assert.match(r.body, /India/); assert.doesNotMatch((await open("admin", "/", p.admin.cookie)).body, /People by country/);
});
