// The payment pages, with a stand-in for Razorpay. Starts its own copy of the built app, so your keys are never used.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { db, env, sql, person, signIn, team } from "../../../backend/tests/helpers.mjs";

const links = new Map(), asked = [], site = "http://localhost:3100", p = {}; let app, down = false;
const fake = http.createServer((q, r) => { let b = ""; q.on("data", d => b += d).on("end", () => {
  const say = (s, x) => { r.writeHead(s, { "content-type": "application/json" }); r.end(JSON.stringify(x)); }, [, id, cancel] = q.url.match(/^\/v1\/payment_links(?:\/(\w+))?(\/cancel)?$/) ?? [];
  if (down) return say(500, {}); if (q.headers.authorization !== "Basic " + Buffer.from("rzp_test_fake:fakesecret").toString("base64")) return say(401, {});
  if (!id) { const l = { ...JSON.parse(b), id: "plink_" + randomBytes(7).toString("hex"), status: "created", amount_paid: 0, payments: null }; l.short_url = `https://rzp.io/i/${l.id}`; asked.push(l); links.set(l.id, l); return say(200, l); }
  const l = links.get(id); if (!l) return say(400, {}); if (cancel) { if (l.status === "paid") return say(400, {}); l.status = "cancelled"; } say(200, l);
}); });
const pay = (l, n = l.amount) => Object.assign(l, { status: "paid", amount_paid: n, payments: [{ payment_id: "pay_Fake1", method: "upi", status: "captured" }] });
async function cookieOf(c) {
  const jar = {}, { access_token, refresh_token } = (await c.auth.getSession()).data.session, k = createServerClient(env.API_URL, env.PUBLISHABLE_KEY, { cookies: { getAll: () => [], setAll: l => l.forEach(x => { if (x.value) jar[x.name] = x.value; }) } });
  await k.auth.setSession({ access_token, refresh_token }); await new Promise(r => setTimeout(r, 50)); return Object.entries(jar).map(([a, b]) => `${a}=${b}`).join("; ");
}
const page = (path, cookie = p.a.cookie) => fetch(site + path, { headers: { cookie }, redirect: "manual" }).then(async r => ({ status: r.status, body: (await r.text()).replace(/<!-- -->/g, "") }));
// Presses a button the way a browser without scripts does
async function press(path, label) {
  const { body } = await page(path), form = body.match(/<form[\s\S]*?<\/form>/g)?.find(f => f.includes(label)); assert.ok(form, `${label} on ${path}`); const f = new FormData(), text = s => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  for (const [tag] of form.matchAll(/<input[^>]*>/g)) f.append(text(tag.match(/name="([^"]*)"/)[1]), text(tag.match(/value="([^"]*)"/)?.[1] ?? ""));
  const r = await fetch(site + path, { method: "POST", headers: { cookie: p.a.cookie, origin: site }, body: f, redirect: "manual" }); return { status: r.status, to: r.headers.get("location"), body: await r.text() };
}
const rpc = async (who, f, a) => { const { data, error } = await p[who].c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
const paidRows = o => sql("select half, amount, method from public.payments where order_id = $1 order by half", [o]).then(r => r.map(x => [x.half, x.amount, x.method]));
const order = async () => { const o = await rpc("a", "place_order", { p_bots: ["order-taking"] }); await rpc("admin", "send_quote", { p_order: o, p_price: 9001, p_days: 5, p_scope: "All" }); await rpc("a", "accept_quote", { p_order: o, p_price: 9001 }); return o; };
before(async () => {
  await new Promise(r => fake.listen(0, "127.0.0.1", r));
  app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3100"], { cwd: new URL("..", import.meta.url), stdio: "ignore", env: { ...process.env, RAZORPAY_API: `http://127.0.0.1:${fake.address().port}`, RAZORPAY_KEY_ID: "rzp_test_fake", RAZORPAY_KEY_SECRET: "fakesecret", RAZORPAY_WEBHOOK_SECRET: "hook", PAY_KEY: "only-for-this-computer-pay", SITE_HOST: "localhost:3100" } });
  const a = await person("Payer"), c = await signIn(a, "password"); p.a = { ...a, c, cookie: await cookieOf(c) }; p.admin = await team("Admin", "admin"); await rpc("a", "save_business", { p_name: "Pay shop", p_social: "", p_website: "" });
  for (let i = 0; i < 60; i++) { if (await fetch(site + "/sign-in").then(r => r.ok, () => false)) return; await new Promise(r => setTimeout(r, 250)); } throw new Error("The app did not start. Run npm run build first.");
});
after(async () => { app?.kill(); fake.close(); fake.closeAllConnections(); await db.end(); });

test("a buyer pays both halves through the links, and the overview shows it", async () => {
  const o = await order(), path = `/account/orders/${o}`; let r = await page(path); assert.match(r.body, /Pay the first half to start/); assert.match(r.body, /Test mode: no real money moves/); assert.match((await page("/account/payments")).body, /Pay ₹4,501/);
  r = await press(path, "Pay ₹4,501"); const l = asked.at(-1); assert.equal(r.status, 303); assert.equal(r.to, l.short_url);
  assert.deepEqual([l.amount, l.currency, l.accept_partial, l.callback_url, l.description], [450100, "INR", false, site + path, `EZ-${o}, first half`]); assert.ok(l.reference_id.length <= 40); assert.equal(l.customer, undefined, "no personal details are sent");
  const made = asked.length; assert.equal((await press("/account/payments", "Pay ₹4,501")).to, l.short_url); assert.equal(asked.length, made, "the same link is used again");
  // Coming back with an address that claims it is paid proves nothing.
  const home = `${path}?razorpay_payment_link_reference_id=${l.reference_id}&razorpay_payment_link_status=paid&razorpay_payment_id=pay_x`; assert.match((await page(home)).body, /has not reached us yet/); assert.deepEqual(await paidRows(o), []);
  pay(l); assert.match((await page(home)).body, /Payment received/); await page(home); assert.deepEqual(await paidRows(o), [[1, 4501, "Razorpay test, upi, pay_Fake1"]]); assert.doesNotMatch((await page(path)).body, /Pay the second half to go live/);
  await sql("update public.orders set stage = 6 where id = $1", [o]); await rpc("admin", "mark_ready", { p_order: o, p_url: "" }); await rpc("a", "accept_work", { p_order: o }); assert.match((await page(path)).body, /Pay the second half to go live/);
  assert.equal((await press(path, "Pay ₹4,500")).to, asked.at(-1).short_url); assert.equal(asked.at(-1).amount, 450000); pay(asked.at(-1));
  const { body } = await page("/account"); assert.equal((await paidRows(o)).length, 2); for (const see of [/Agents ordered/, /Being built/, /Still to pay/, /Paid each month/, /₹9,001 of ₹9,001/, /Agent details/]) assert.match(body, see);
});
test("Razorpay's own message records the money once, and a false one does nothing", async () => {
  const o = await order(); await press(`/account/orders/${o}`, "Pay ₹4,501"); const l = asked.at(-1), body = JSON.stringify({ event: "payment_link.paid", payload: { payment_link: { entity: { id: l.id, status: "paid" } } } });
  const hook = (sig, b = body) => fetch(site + "/api/razorpay", { method: "POST", headers: sig ? { "x-razorpay-signature": sig } : {}, body: b }).then(r => r.status), good = createHmac("sha256", "hook").update(body).digest("hex");
  assert.equal(await hook(""), 401); assert.equal(await hook("0".repeat(64)), 401); assert.equal(await hook(good, body + " "), 401); assert.equal(await hook(good), 204); assert.deepEqual(await paidRows(o), [], "Razorpay itself still says it is not paid");
  pay(l); assert.deepEqual(await Promise.all([hook(good), hook(good)]), [204, 204]); assert.equal((await paidRows(o)).length, 1);
});
test("a wrong amount, a cancelled link or a Razorpay that is down never opens an order", async () => {
  const o = await order(), path = `/account/orders/${o}`; await press(path, "Pay ₹4,501"); const l = asked.at(-1); pay(l, 100); assert.equal((await page(path)).status, 200); assert.deepEqual(await paidRows(o), []);
  Object.assign(l, { status: "cancelled", amount_paid: 0 }); const r = await press(path, "Pay ₹4,501"); assert.notEqual(r.to, l.short_url); assert.equal(r.to, asked.at(-1).short_url);
  down = true; try { assert.equal((await page(path)).status, 200); assert.match((await press(path, "Pay ₹4,501")).body, /did not open/); } finally { down = false; }
});
