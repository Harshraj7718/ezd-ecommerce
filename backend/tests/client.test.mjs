import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { db, sql, person, signIn, team, newClient } from "./helpers.mjs";

const p = {}, client = async n => { const x = await person(n); return { ...x, c: await signIn(x, "password") }; };
before(async () => { [p.a, p.b, p.admin, p.owner, p.dev] = await Promise.all([client("Asha"), client("Bela"), team("Admin", "admin"), team("Owner", "super_admin"), team("Dev", "developer")]); });
after(() => db.end());
const fine = async (c, f, a) => { const { data, error } = await c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
const refused = async (c, f, a, like) => { const { error } = await c.rpc(f, a); assert.ok(error, `${f} should be refused`); if (like) assert.match(error.message, like); return error; };
const order = (who, bots = ["order-taking"]) => fine(who.c, "place_order", { p_bots: bots });
const see = async (who, id) => (await fine(who.c, "my_orders")).find(o => o.id === id);
const quote = (id, price = 40001) => sql("update public.orders set stage = 1, price = $2, days = 14, scope = 'All of it', change_asked_at = null where id = $1", [id, price]);

test("an order keeps the bots, the order they were picked in, and the business name", async () => {
  const id = await fine(p.a.c, "place_order", { p_bots: ["size-finder", "whatsapp-sales", "size-finder"], p_note: " After 7 pm ", p_business: "Asha Boutique", p_support: true });
  const o = await see(p.a, id);
  assert.deepEqual(o.bots, [{ id: "size-finder", name: "Size Finder" }, { id: "whatsapp-sales", name: "WhatsApp Sales Agent" }]);
  assert.equal(o.note, "After 7 pm"); assert.equal(o.stage, 0); assert.equal(o.price, null);
  assert.equal((await fine(p.a.c, "my_business")).name, "Asha Boutique");
});

test("empty, unknown and hidden bots cannot be ordered", async () => {
  for (const bots of [[], null, ["nope"], ["ugc-ads"], ["order-taking", "nope"]]) await refused(p.a.c, "place_order", { p_bots: bots });
});

test("another client, the team and visitors cannot reach an order or a question", async () => {
  const id = await order(p.a), ticket = await fine(p.a.c, "open_ticket", { p_title: "Bill", p_text: "Where is it?", p_order: id });
  await quote(id);
  const [{ id: file }] = await sql("insert into public.order_files (order_id, label) values ($1, 'Menu') returning id", [id]);
  for (const c of [p.b.c, p.admin.c, p.owner.c, p.dev.c, newClient()]) {
    const mine = await c.rpc("my_orders"); assert.ok(mine.error || !mine.data.length);
    for (const [f, a] of [["my_order_messages", { p_order: id }], ["my_ticket_messages", { p_ticket: ticket }]]) { const r = await c.rpc(f, a); assert.ok(r.error || !r.data.length, f); }
    for (const [f, a] of [["write_to_team", { p_order: id, p_text: "x" }], ["accept_quote", { p_order: id, p_price: 40001 }], ["ask_change", { p_order: id, p_text: "x" }], ["decline_quote", { p_order: id, p_price: 40001, p_cause: "price" }], ["accept_work", { p_order: id }],
      ["start_file", { p_order: id, p_name: "x.pdf", p_file: file }], ["finish_file", { p_order: id, p_file: file, p_name: "x" }], ["reply_ticket", { p_ticket: ticket, p_text: "x" }], ["open_ticket", { p_title: "x", p_text: "x", p_order: id }]]) await refused(c, f, a);
  }
});

test("no order table can be read or changed directly", async () => {
  for (const c of [newClient(), p.a.c, p.admin.c, p.owner.c]) await Promise.all(["businesses", "business_members", "business_invites", "bots", "orders", "order_bots", "payments", "refunds", "order_messages", "order_files", "tickets", "ticket_messages", "builders", "agents", "agent_reviews", "payouts", "payout_lines"].flatMap(t =>
    [c.from(t).select("*"), c.from(t).insert({})].map(async q => assert.equal((await q).error?.code, "42501", t))));
  const open = await sql(`select c.relname, r.role, x.what from pg_class c join pg_namespace n on n.oid = c.relnamespace, (values ('anon'), ('authenticated')) r(role), (values ('select'), ('insert'), ('update'), ('delete'), ('truncate')) x(what)
    where n.nspname in ('public', 'private') and c.relkind in ('r', 'v') and has_table_privilege(r.role, c.oid, x.what)`);
  assert.deepEqual(open, []);
});

test("a quote is accepted once, at the price the client saw", async () => {
  const id = await order(p.a);
  await refused(p.a.c, "accept_quote", { p_order: id, p_price: 1 }, /no quote/);
  await quote(id);
  await refused(p.a.c, "accept_quote", { p_order: id, p_price: 100 }, /changed/);
  await fine(p.a.c, "accept_quote", { p_order: id, p_price: 40001 });
  await refused(p.a.c, "accept_quote", { p_order: id, p_price: 40001 }, /no quote/);
  await refused(p.a.c, "ask_change", { p_order: id, p_text: "cheaper" }, /nothing to change/);
});

test("asking for a change holds the quote until a new one comes", async () => {
  const id = await order(p.a); await quote(id);
  await refused(p.a.c, "ask_change", { p_order: id, p_text: "  " }, /should change/);
  await fine(p.a.c, "ask_change", { p_order: id, p_text: "Only one bot please" });
  await refused(p.a.c, "accept_quote", { p_order: id, p_price: 40001 }, /new quote/);
  assert.equal((await fine(p.a.c, "my_order_messages", { p_order: id }))[0].body, "Only one bot please");
  await quote(id, 20000); await fine(p.a.c, "accept_quote", { p_order: id, p_price: 20000 });
});

test("work can be accepted only when it is ready", async () => {
  const id = await order(p.a); await quote(id); await fine(p.a.c, "accept_quote", { p_order: id, p_price: 40001 });
  await refused(p.a.c, "accept_work", { p_order: id }, /no finished work/);
  await sql("update public.orders set stage = 6, ready_at = now() where id = $1", [id]);
  await fine(p.a.c, "ask_change", { p_order: id, p_text: "Wrong timing" });
  await refused(p.a.c, "accept_work", { p_order: id });
  await sql("update public.orders set ready_at = now(), change_asked_at = null where id = $1", [id]);
  await fine(p.a.c, "accept_work", { p_order: id });
  await refused(p.a.c, "accept_work", { p_order: id });
});

test("work cannot start without an accepted quote, even by mistake in the database", async () => {
  const id = await order(p.a); await quote(id);
  await assert.rejects(sql("update public.orders set stage = 2 where id = $1", [id]), /check/);
});

test("a file reaches only its own business", async () => {
  const id = await order(p.a), up = (c, name, type = "application/pdf") => c.storage.from("order-files").upload(name, new Blob(["%PDF-1.4 test"], { type }), { contentType: type, upsert: true });
  const file = await fine(p.a.c, "start_file", { p_order: id, p_name: "menu.pdf" }), path = `${id}/${file}`;
  await refused(p.a.c, "finish_file", { p_order: id, p_file: file, p_name: "menu.pdf" }, /did not arrive/);
  for (const c of [p.b.c, p.admin.c, newClient()]) assert.ok((await up(c, path)).error);
  assert.ok((await up(p.a.c, `${id}/other`)).error, "only a place we gave out");
  assert.ok((await up(p.a.c, path, "text/html")).error, "web pages are refused");
  assert.equal((await up(p.a.c, path)).error, null);
  await fine(p.a.c, "finish_file", { p_order: id, p_file: file, p_name: "menu.pdf" });
  assert.equal((await see(p.a, id)).files[0].file_name, "menu.pdf");
  assert.equal((await up(p.a.c, path)).error, null, "can be replaced");
  assert.equal((await p.a.c.storage.from("order-files").createSignedUrl(path, 60)).error, null);
  for (const c of [p.b.c, p.dev.c, newClient()]) { assert.ok((await c.storage.from("order-files").createSignedUrl(path, 60)).error); assert.ok((await c.storage.from("order-files").download(path)).error); }
});

test("nobody can flood the team with messages", async () => {
  const id = await order(p.a), ticket = await fine(p.a.c, "open_ticket", { p_title: "Many", p_text: "First" });
  const many = (f, a) => Promise.all(Array.from({ length: 35 }, (_, i) => p.a.c.rpc(f, { ...a, p_text: `Message ${i}` }))).then(r => r.filter(x => !x.error).length);
  assert.equal(await many("write_to_team", { p_order: id }), 30);
  assert.equal(await many("reply_ticket", { p_ticket: ticket }), 29);
  await sql("update public.order_messages set at = now() - interval '61 minutes' where order_id = $1", [id]);
  await fine(p.a.c, "write_to_team", { p_order: id, p_text: "An hour later" });
});

test("questions get replies until they are closed", async () => {
  const id = await fine(p.b.c, "open_ticket", { p_title: "GST", p_text: "Please add my number" });
  await sql("insert into public.ticket_messages (ticket_id, from_team, author_id, body) values ($1, true, $2, 'Done')", [id, p.admin.id]);
  const talk = await fine(p.b.c, "my_ticket_messages", { p_ticket: id });
  assert.deepEqual(talk.map(m => m.author), ["Bela", "EzyDhandha team"], "team names stay private");
  assert.equal((await fine(p.b.c, "my_tickets"))[0].answered, true);
  await sql("update public.tickets set is_open = false where id = $1", [id]);
  await refused(p.b.c, "reply_ticket", { p_ticket: id, p_text: "Thanks" }, /closed/);
});

test("staff join by invite, share the orders, and lose them when removed", async () => {
  const owner = await client("Owner of shop"), staff = await client("Staff"), id = await order(owner);
  const token = await fine(owner.c, "invite_member", { p_email: staff.email });
  await refused(p.b.c, "accept_member_invite", { p_token: token }, /different email/);
  assert.equal((await fine(newClient(), "read_member_invite", { p_token: token }))[0].email, staff.email);
  await fine(staff.c, "accept_member_invite", { p_token: token });
  await refused(staff.c, "accept_member_invite", { p_token: token }, /does not work/);
  assert.ok(await see(staff, id));
  for (const [f, a] of [["invite_member", { p_email: "x@example.test" }], ["save_business", { p_name: "Mine", p_social: "", p_website: "" }], ["remove_member", { p_user: owner.id }]]) await refused(staff.c, f, a, /owner/);
  await refused(owner.c, "remove_member", { p_user: owner.id }); await refused(owner.c, "remove_member", { p_user: p.b.id }, /not on your list/);
  await fine(owner.c, "remove_member", { p_user: staff.id });
  assert.deepEqual(await fine(staff.c, "my_orders"), []);
  assert.equal((await fine(staff.c, "my_business")).is_owner, true);
});

test("a person with orders of their own is not moved to another business", async () => {
  const x = await client("Busy"); await order(x);
  const token = await fine(p.b.c, "invite_member", { p_email: x.email });
  await refused(x.c, "accept_member_invite", { p_token: token }, /another business/);
  assert.equal((await fine(x.c, "my_orders")).length, 1);
});

test("old and cancelled staff invites are refused", async () => {
  const x = await client("Late"), one = await fine(p.b.c, "invite_member", { p_email: x.email });
  await sql("update public.business_invites set expires_at = now() where email = $1", [x.email]);
  await refused(x.c, "accept_member_invite", { p_token: one });
  const two = await fine(p.b.c, "invite_member", { p_email: x.email }), invite = (await fine(p.b.c, "my_business")).invites.find(i => i.email === x.email);
  await refused(p.a.c, "cancel_member_invite", { p_id: invite.id });
  await fine(p.b.c, "cancel_member_invite", { p_id: invite.id });
  await refused(x.c, "accept_member_invite", { p_token: two });
});

test("business details are checked", async () => {
  const save = (social, website = "") => ({ p_name: "Bela Foods", p_social: social, p_website: website });
  for (const bad of ["@belafoods", "@bela.foods", "javascript:alert(1)", "ftp://bela.example", "https://bela", "https://bela.example/a b"]) { await refused(p.b.c, "save_business", save(bad), /full link/); await refused(p.b.c, "save_business", save("", bad), /website link/); }
  await fine(p.b.c, "save_business", save("instagram.com/belafoods", "http://bela.example"));
  const b = await fine(p.b.c, "my_business"); assert.equal(b.social, "https://instagram.com/belafoods"); assert.equal(b.website, "http://bela.example");
  await fine(p.b.c, "save_business", save("")); assert.equal((await fine(p.b.c, "my_business")).website, "");
  await refused(p.b.c, "save_my_name", { p_name: " " });
});

test("orders waiting for a quote are capped at 10, also when sent together", async () => {
  const x = await client("Fast"), r = await Promise.all(Array.from({ length: 14 }, () => x.c.rpc("place_order", { p_bots: ["order-taking"] })));
  assert.equal(r.filter(y => !y.error).length, 10);
});

test("a buyer can say no to a quote with a reason, and the order closes", async () => {
  const id = await order(p.a), no = more => ({ p_order: id, p_price: 40001, p_cause: "price", p_text: "", ...more }), one = async (o = id) => (await fine(p.a.c, "my_orders")).find(x => x.id === o);
  await refused(p.a.c, "decline_quote", no({ p_price: null }), /no quote/); await quote(id);
  for (const [more, like] of [[{ p_price: 5 }, /changed/], [{ p_cause: "made up" }, /Choose the reason/], [{ p_cause: null }, /Choose the reason/], [{ p_cause: "other", p_text: " " }, /few words/], [{ p_text: "x".repeat(301) }, /under 300/]]) await refused(p.a.c, "decline_quote", no(more), like);
  const both = await Promise.all([p.a.c.rpc("decline_quote", no({ p_text: "Over our budget" })), p.a.c.rpc("accept_quote", { p_order: id, p_price: 40001 })]); assert.equal(both.filter(r => !r.error).length, 1, "only one answer counts");
  if (both[0].error) { const again = await order(p.a); await quote(again); await fine(p.a.c, "decline_quote", { ...no(), p_order: again, p_text: "Over our budget" }); const o = await one(again); assert.deepEqual([o.said_no, o.close_reason, !!o.closed_at], ["price", "Over our budget", true]); }
  else { const o = await one(); assert.deepEqual([o.said_no, o.close_reason, !!o.closed_at], ["price", "Over our budget", true]); }
  const x = await order(p.a); await quote(x); await fine(p.a.c, "ask_change", { p_order: x, p_text: "Cheaper" }); await fine(p.a.c, "decline_quote", { ...no(), p_order: x, p_cause: "not_now" }); assert.equal((await one(x)).said_no, "not_now", "also while a change is asked");
  await refused(p.a.c, "accept_quote", { p_order: x, p_price: 40001 }, /closed/); await refused(p.a.c, "decline_quote", { ...no(), p_order: x }, /closed/); await refused(p.admin.c, "send_quote", { p_order: x, p_price: 100, p_days: 1, p_scope: "x" }, /closed/);
  const told = async c => (await fine(c, "team_notifications")).filter(n => n.href === `/orders/${x}`).length; assert.equal(await told(p.admin.c), 1); assert.equal(await told(p.dev.c), 0); assert.equal(await told(p.owner.c), 0);
  const n = await fine(p.owner.c, "owner_numbers"), q = n.refused.find(r => r.order === x); assert.deepEqual([q.state, q.cause], ["no", "not_now"]); assert.ok(n.no_causes.not_now >= 1);
});
