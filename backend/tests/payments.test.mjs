// Online payment: which link may be made, and that money is recorded once and only when our own server says so.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { db, sql, person, signIn, team, newClient } from "./helpers.mjs";

const p = {}, server = newClient(), key = "only-for-this-computer-pay", fine = async (c, f, a) => { const { data, error } = await c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
const refused = async (c, f, a, like) => { const { error } = await c.rpc(f, a); assert.ok(error, `${f} should be refused`); if (like) assert.match(error.message, like); };
const client = async n => { const x = await person(n); return { ...x, c: await signIn(x, "password") }; }, newId = () => "plink_" + randomBytes(7).toString("hex");
const see = async id => (await fine(p.a.c, "my_orders")).find(o => o.id === id);
const accepted = async (price = 9001) => { const [id] = [await fine(p.a.c, "place_order", { p_bots: ["order-taking"] })]; await fine(p.admin.c, "send_quote", { p_order: id, p_price: price, p_days: 10, p_scope: "All" }); await fine(p.a.c, "accept_quote", { p_order: id, p_price: price }); return id; };
const keep = (order, half, amount, id = newId(), more) => ({ p_key: key, p_order: order, p_half: half, p_amount: amount, p_id: id, p_url: "https://rzp.io/i/x", p_test: true, ...more });
const finish = (id, amount, more) => fine(server, "finish_pay_link", { p_key: key, p_id: id, p_paid: true, p_amount: amount, p_ref: "pay_Test1", p_method: "card", ...more });
before(async () => { [p.a, p.b, p.admin] = await Promise.all([client("Asha"), client("Bela"), team("Admin", "admin")]); });
after(async () => { for (const x of [p.a, p.b]) await sql("update public.orders set closed_at = coalesce(closed_at, now()) where placed_by = $1", [x.id]); await db.end(); });

test("only a server with the key can make links or say that money arrived", async () => {
  const o = await accepted(), id = newId();
  for (const c of [server, p.a.c, p.admin.c]) for (const bad of ["", "wrong", null]) { await refused(c, "keep_pay_link", keep(o, 1, 4501, id, { p_key: bad })); await refused(c, "finish_pay_link", { p_key: bad, p_id: id, p_paid: true, p_amount: 4501 }); await refused(c, "order_pay_links", { p_key: bad, p_order: o }); }
  await refused(p.a.c, "finish_pay_link", { p_key: key, p_id: id, p_paid: true, p_amount: 4501 }); assert.equal((await see(o)).payments.length, 0);
  for (const x of ["pay_key", "pay_links"]) assert.ok((await p.a.c.schema("private").from(x).select("*")).error);
});

test("each half gets its own link, only when it is due, and is recorded once", async () => {
  const o = await fine(p.a.c, "place_order", { p_bots: ["order-taking"] }); await refused(p.a.c, "pay_due", { p_order: o }, /nothing to pay/);
  await fine(p.admin.c, "send_quote", { p_order: o, p_price: 9001, p_days: 10, p_scope: "All" }); await refused(p.a.c, "pay_due", { p_order: o }, /nothing to pay/); await refused(server, "keep_pay_link", keep(o, 1, 4501), /has changed/);
  await fine(p.a.c, "accept_quote", { p_order: o, p_price: 9001 }); assert.deepEqual(await fine(p.a.c, "pay_due", { p_order: o }), { half: 1, amount: 4501, link: null }); await refused(p.b.c, "pay_due", { p_order: o }, /not found/); await refused(server, "pay_due", { p_order: o });
  for (const [h, n] of [[1, 4500], [2, 4500], [1, 1], [3, 4501]]) await refused(server, "keep_pay_link", keep(o, h, n), /has changed/); await refused(server, "keep_pay_link", keep(o, 1, 4501, newId(), { p_url: "javascript:x" }));
  const one = newId(), two = newId(), kept = await Promise.all([one, two].map(id => fine(server, "keep_pay_link", keep(o, 1, 4501, id)))); assert.equal(kept[0].id, kept[1].id, "two clicks share one link"); const id = kept[0].id;
  assert.deepEqual(await fine(p.a.c, "my_pay_links"), [id]); assert.deepEqual(await fine(p.b.c, "my_pay_links"), []); assert.equal((await fine(p.a.c, "pay_due", { p_order: o })).link, id);
  await refused(server, "finish_pay_link", { p_key: key, p_id: id, p_paid: true, p_amount: 4500 }, /does not match/); assert.equal((await see(o)).payments.length, 0);
  assert.deepEqual(await Promise.all([1, 2, 3].map(() => finish(id, 4501))), ["paid", "paid", "paid"]); let v = await see(o);
  assert.equal(v.stage, 2); assert.ok(v.due_on); assert.deepEqual(v.payments.map(x => [x.half, x.amount, x.method]), [[1, 4501, "Razorpay test, card, pay_Test1"]]); assert.deepEqual(await fine(p.a.c, "my_pay_links"), []);
  const news = (await fine(p.a.c, "my_notifications", { p_seller: false })).list.filter(n => n.body === `We received ₹4,501 for EZ-${o}`); assert.equal(news.length, 1);
  await refused(p.a.c, "pay_due", { p_order: o }, /nothing to pay/); await sql("update public.orders set stage = 6 where id = $1", [o]); await fine(p.admin.c, "mark_ready", { p_order: o, p_url: "" }); await refused(p.a.c, "pay_due", { p_order: o }, /nothing to pay/);
  await fine(p.a.c, "accept_work", { p_order: o }); assert.deepEqual(await fine(p.a.c, "pay_due", { p_order: o }), { half: 2, amount: 4500, link: null });
  const last = (await fine(server, "keep_pay_link", keep(o, 2, 4500))).id; assert.equal(await finish(last, 4500), "paid"); v = await see(o); assert.equal(v.payments.length, 2); assert.equal(v.stage, 6); await fine(p.admin.c, "move_order", { p_order: o, p_from: 6, p_to: 7 });
});

test("a cancelled link makes room for a new one", async () => {
  const o = await accepted(), old = (await fine(server, "keep_pay_link", keep(o, 1, 4501))).id; assert.equal(await finish(old, 0, { p_paid: false }), "closed"); const fresh = newId(); assert.equal((await fine(server, "keep_pay_link", keep(o, 1, 4501, fresh))).id, fresh);
  assert.equal(await finish("plink_unknown1", 1), "unknown"); assert.deepEqual(await fine(server, "order_pay_links", { p_key: key, p_order: o }), [fresh]);
});

test("money that was not expected opens one urgent question for the team and is never counted twice", async () => {
  const o = await accepted(), id = (await fine(server, "keep_pay_link", keep(o, 1, 4501))).id; await fine(p.admin.c, "record_payment", { p_order: o, p_half: 1, p_method: "UPI" });
  assert.equal(await finish(id, 4501), "extra"); assert.equal(await finish(id, 4501), "extra"); assert.deepEqual((await see(o)).payments.map(x => x.method), ["UPI"]);
  const closed = await accepted(), late = (await fine(server, "keep_pay_link", keep(closed, 1, 4501))).id; await fine(p.admin.c, "close_order", { p_order: closed, p_reason: "Stopped" }); assert.equal(await finish(late, 4501), "extra"); assert.equal((await see(closed)).payments.length, 0);
  for (const x of [o, closed]) { const t = await sql("select urgent, is_open, (select body from public.ticket_messages m where m.ticket_id = t.id) body from public.tickets t where order_id = $1", [x]); assert.equal(t.length, 1); assert.ok(t[0].urgent && t[0].is_open); assert.match(t[0].body, /4501 rupees.*sent back.*pay_Test1/); }
});
