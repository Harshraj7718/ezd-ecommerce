import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { db, sql, person, signIn, team, newClient } from "./helpers.mjs";

const p = {}, fine = async (c, f, a) => { const { data, error } = await c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
const refused = async (c, f, a, like) => { const { error } = await c.rpc(f, a); assert.ok(error, `${f} should be refused`); if (like) assert.match(error.message, like); };
const client = async n => { const x = await person(n); return { ...x, c: await signIn(x, "password") }; };
const news = async (x, seller = false) => { const r = await fine(x.c, "my_notifications", { p_seller: seller }); return { unread: r.unread, all: r.list.map(n => n.body), list: r.list }; };
before(async () => { [p.a, p.b, p.maker, p.admin, p.owner] = await Promise.all([client("Asha"), client("Bela"), client("Maker"), team("Admin", "admin"), team("Owner", "super_admin")]); });
after(() => db.end());

test("each step of an order reaches the client and the builder, and nobody else", async () => {
  await sql("insert into public.user_roles (user_id, role) values ($1, 'builder')", [p.maker.id]);
  await sql("insert into public.builders (user_id, status, name, about, legal_name, id_number, bank_name, bank_account, bank_code, bank_ok) values ($1, 'approved', 'Maker', 'x', 'x', 'ABCDE1234F', 'x', '000111222333', 'TEST0000001', true)", [p.maker.id]);
  const [id] = await fine(p.maker.c, "new_agents", { p_names: [`News ${Date.now()}`] }), bot = `ag-${id}`; await sql("insert into public.bots (id, name, builder_id, price, days) values ($1, $1, $2, 40000, 5)", [bot, p.maker.id]);
  const o = await fine(p.a.c, "place_order", { p_bots: [bot] }), do_ = (f, a) => fine(p.admin.c, f, { p_order: o, ...a });
  assert.deepEqual((await news(p.maker, true)).all, [`New order EZ-${o} for ${bot}`]); assert.deepEqual((await news(p.a)).all, []);
  await do_("send_quote", { p_price: 1234567, p_days: 5, p_scope: "All" }); await fine(p.a.c, "accept_quote", { p_order: o, p_price: 1234567 }); await do_("record_payment", { p_half: 1, p_method: "Bank" }); await do_("reply_order", { p_text: "Hello" }); await do_("ask_file", { p_label: "Menu" }); await do_("move_order", { p_from: 2, p_to: 3 });
  const n = await news(p.a); assert.equal(n.unread, 5); assert.deepEqual(n.all, [`EZ-${o} is now at the step Design`, `We need a file from you for EZ-${o}`, `New message from our team on EZ-${o}`, `We received ₹6,17,284 for EZ-${o}`, `Your quote for EZ-${o} is ready`]);
  assert.match((await news(p.maker, true)).all[0], /The buyer paid ₹6,17,284/); assert.deepEqual((await news(p.a, true)).all, []); assert.deepEqual((await news(p.b)).all, []); assert.deepEqual((await news(p.maker)).all, []);
  await fine(p.b.c, "read_notifications", { p_upto: n.list[0].id }); assert.equal((await news(p.a)).unread, 5);
  await fine(p.a.c, "read_notifications", { p_upto: n.list[1].id }); assert.equal((await news(p.a)).unread, 1, "one that came later stays new"); await fine(p.a.c, "read_notifications", { p_upto: n.list[0].id }); assert.equal((await news(p.a)).unread, 0);
  await refused(newClient(), "my_notifications", {}); await refused(newClient(), "read_notifications", { p_upto: 1 });
});

test("answers to questions and builder checks send a notification", async () => {
  const t = await fine(p.b.c, "open_ticket", { p_title: "Opening hours", p_text: "When?" }); await fine(p.admin.c, "answer_ticket", { p_ticket: t, p_text: "Nine" }); const n = await news(p.b);
  assert.deepEqual(n.all, ['We answered your question "Opening hours"']); assert.equal(n.list[0].href, `/account/help/${t}`); assert.equal((await news(p.b, true)).unread, 1);
  await sql("update public.builders set bank_ok = false where user_id = $1", [p.maker.id]); await fine(p.admin.c, "check_bank", { p_user: p.maker.id, p_last: "2333TEST0000001" }); assert.equal((await news(p.maker, true)).all[0], "Your new bank details are checked");
});

test("everyone can read the contact details, and only a super admin can change them", async () => {
  const [old] = await sql("select email, phone, address from private.contact"), set = { p_email: "Hello@shop.example", p_phone: "+49 30 1234567", p_address: "1 Test Street" };
  try {
    for (const c of [newClient(), p.a.c, p.admin.c]) await refused(c, "set_contact", set);
    for (const bad of [{ p_email: "x" }, { p_phone: "call me" }, { p_address: "x".repeat(301) }]) await refused(p.owner.c, "set_contact", { ...set, ...bad }, /Check|300/);
    await fine(p.owner.c, "set_contact", set); assert.deepEqual(await fine(newClient(), "contact_details"), { email: "hello@shop.example", phone: "+49 30 1234567", address: "1 Test Street" });
  } finally { await sql("update private.contact set email = $1, phone = $2, address = $3", [old.email, old.phone, old.address]); }
});
