import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { db, sql, person, signIn, team, newClient } from "./helpers.mjs";

const p = {}, client = async n => { const x = await person(n); return { ...x, c: await signIn(x, "password") }; };
before(async () => { [p.a, p.b, p.admin, p.owner, p.dev] = await Promise.all([client("Asha"), client("Bela"), team("Admin", "admin"), team("Owner", "super_admin"), team("Dev", "developer")]); });
after(() => db.end());
const fine = async (c, f, a) => { const { data, error } = await c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
const refused = async (c, f, a, like) => { const { error } = await c.rpc(f, a); assert.ok(error, `${f} should be refused`); if (like) assert.match(error.message, like); return error; };
const order = who => fine(who.c, "place_order", { p_bots: ["order-taking"] });
const see = async (who, id) => (await fine(who.c, "my_orders")).find(o => o.id === id);
const quote = (id, price = 9001) => fine(p.admin.c, "send_quote", { p_order: id, p_price: price, p_days: 10, p_scope: "Everything" });
const pay = (id, half) => fine(p.admin.c, "record_payment", { p_order: id, p_half: half, p_method: "UPI" });
const paidOrder = async (who, price) => { const id = await order(who); await quote(id, price); await fine(who.c, "accept_quote", { p_order: id, p_price: price ?? 9001 }); await pay(id, 1); return id; };

test("only admins and super admins can use the admin functions", async () => {
  const id = await order(p.a), x = "00000000-0000-0000-0000-000000000000";
  const jobs = { team_orders: {}, team_order_messages: { p_order: id }, team_tickets: {}, team_ticket_messages: { p_ticket: 1 }, team_refunds: {}, team_clients: {}, team_bots: {}, send_quote: { p_order: id, p_price: 500, p_days: 1, p_scope: "x" }, record_payment: { p_order: id, p_half: 1, p_method: "x" },
    move_order: { p_order: id, p_from: 0, p_to: 1 }, mark_ready: { p_order: id, p_url: "" }, set_order_team: { p_order: id, p_team: "x", p_due: null }, reply_order: { p_order: id, p_text: "x" }, ask_file: { p_order: id, p_label: "x" }, drop_file_ask: { p_order: id, p_file: x },
    close_order: { p_order: id, p_reason: "x" }, answer_ticket: { p_ticket: 1, p_text: "x" }, set_ticket: { p_ticket: 1, p_open: false, p_urgent: null }, decide_refund: { p_refund: 1, p_yes: true, p_answer: "x" }, set_bot_sale: { p_bot: "order-taking", p_on: false }, save_shop_agent: { p_data: {} },
    team_builders: {}, decide_builder: { p_user: x, p_decision: "approve" }, check_bank: { p_user: x, p_last: "x" }, team_agents: {}, decide_agent: { p_agent: 1, p_version: 1, p_decision: "approve" }, team_payouts: {}, prepare_payout: { p_builder: x, p_amount: 1 } };
  const granted = await sql(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prosrc ~ 'need_admin|team_order\\(' and has_function_privilege('authenticated', p.oid, 'execute')`);
  assert.deepEqual(granted.map(g => g.proname).sort(), Object.keys(jobs).sort(), "every admin function is in this test");
  const stolen = await signIn(p.admin, "password");
  for (const c of [newClient(), p.a.c, p.dev.c, stolen]) await Promise.all(Object.entries(jobs).map(async ([f, a]) => assert.equal((await refused(c, f, a)).code, "42501", f)));
  for (const c of [p.admin.c, p.owner.c]) assert.ok((await fine(c, "team_orders")).some(o => o.id === id && o.email === p.a.email));
});

test("an order goes from request to live, and no step can be skipped", async () => {
  const id = await order(p.a), move = (from, to) => ({ p_order: id, p_from: from, p_to: to }), admin = p.admin.c;
  await refused(admin, "record_payment", { p_order: id, p_half: 1, p_method: "UPI" }, /not accepted the quote/);
  await refused(admin, "move_order", move(0, 1), /first half/);
  for (const bad of [{ p_price: 0 }, { p_days: 0 }, { p_scope: " " }]) await refused(admin, "send_quote", { p_order: id, p_price: 9001, p_days: 10, p_scope: "All", ...bad });
  await quote(id); await quote(id, 9001);
  await refused(admin, "record_payment", { p_order: id, p_half: 1, p_method: "UPI" }, /not accepted the quote/);
  await fine(p.a.c, "accept_quote", { p_order: id, p_price: 9001 });
  await refused(admin, "send_quote", { p_order: id, p_price: 99999, p_days: 1, p_scope: "More" }, /already accepted/);
  await refused(admin, "record_payment", { p_order: id, p_half: 2, p_method: "UPI" }, /accepted the work/);
  await pay(id, 1); await refused(admin, "record_payment", { p_order: id, p_half: 1, p_method: "UPI" }, /already recorded/);
  let o = await see(p.a, id); assert.equal(o.stage, 2); assert.equal(o.payments[0].amount, 4501); assert.ok(o.due_on);
  await refused(admin, "move_order", move(2, 4), /one step/); await refused(admin, "mark_ready", { p_order: id, p_url: "" }, /Testing/);
  const twice = await Promise.all([admin.rpc("move_order", move(2, 3)), admin.rpc("move_order", move(2, 3))]); assert.equal(twice.filter(r => !r.error).length, 1);
  for (const s of [3, 4, 5]) await fine(admin, "move_order", move(s, s + 1));
  await refused(admin, "mark_ready", { p_order: id, p_url: "http://plain.test" }, /https/); await refused(admin, "mark_ready", { p_order: id, p_url: "javascript:alert(1)" });
  await fine(admin, "mark_ready", { p_order: id, p_url: "https://test.example/bot" });
  await fine(p.a.c, "ask_change", { p_order: id, p_text: "Wrong hours" }); assert.ok((await see(p.a, id)).change_asked_at);
  await fine(admin, "mark_ready", { p_order: id, p_url: "" }); await fine(p.a.c, "accept_work", { p_order: id });
  await refused(admin, "move_order", move(6, 7), /second half/); await refused(admin, "move_order", move(6, 5), /accepted the work/);
  await pay(id, 2); await fine(admin, "move_order", move(6, 7));
  o = await see(p.a, id); assert.equal(o.stage, 7); assert.ok(o.live_at); assert.equal(o.payments[0].amount + o.payments[1].amount, 9001);
});

test("nobody works on their own order", async () => {
  const id = await order(p.admin);
  await refused(p.admin.c, "send_quote", { p_order: id, p_price: 500, p_days: 1, p_scope: "Cheap" }, /your own order/);
  await fine(p.owner.c, "send_quote", { p_order: id, p_price: 900, p_days: 1, p_scope: "Fair" });
  await fine(p.admin.c, "accept_quote", { p_order: id, p_price: 900 });
  await refused(p.admin.c, "record_payment", { p_order: id, p_half: 1, p_method: "UPI" }, /your own order/);
});

test("messages show a team name to admins only", async () => {
  const id = await order(p.a), waiting = async () => (await fine(p.admin.c, "team_orders")).find(o => o.id === id).waiting_since;
  await fine(p.a.c, "write_to_team", { p_order: id, p_text: "Hello?" }); assert.ok(await waiting());
  await fine(p.admin.c, "reply_order", { p_order: id, p_text: "Hi" }); assert.equal(await waiting(), null);
  assert.equal((await fine(p.a.c, "my_order_messages", { p_order: id }))[1].author, "EzyDhandha team");
  assert.equal((await fine(p.admin.c, "team_order_messages", { p_order: id }))[1].author, "Admin");
});

test("a closed order takes no more changes, and a paid one cannot be closed", async () => {
  const id = await order(p.a); await refused(p.admin.c, "close_order", { p_order: id, p_reason: "" });
  await fine(p.admin.c, "close_order", { p_order: id, p_reason: "Sent twice" }); assert.equal((await see(p.a, id)).close_reason, "Sent twice");
  await refused(p.a.c, "write_to_team", { p_order: id, p_text: "x" }, /closed/); await refused(p.admin.c, "send_quote", { p_order: id, p_price: 500, p_days: 1, p_scope: "x" }, /closed/);
  await refused(p.admin.c, "close_order", { p_order: await paidOrder(p.a), p_reason: "x" }, /paid/);
});

test("a paid order can be closed once all the money went back", async () => {
  const id = await paidOrder(p.a, 1000), payment = (await see(p.a, id)).payments[0].id;
  for (const n of [200, 300]) {
    await refused(p.admin.c, "close_order", { p_order: id, p_reason: "x" }, /paid/);
    await fine(p.a.c, "ask_refund", { p_payment: payment, p_amount: n, p_why: "Stopped" });
    await fine(p.admin.c, "decide_refund", { p_refund: (await fine(p.admin.c, "team_refunds")).find(r => r.order_id === id && r.status === "asked").id, p_yes: true, p_answer: "Sent" });
  }
  await fine(p.admin.c, "close_order", { p_order: id, p_reason: "Client stopped" }); assert.equal((await see(p.a, id)).close_reason, "Client stopped");
});

test("the team reads client files, but cannot change them", async () => {
  const id = await order(p.a); await fine(p.admin.c, "ask_file", { p_order: id, p_label: "Menu" });
  const file = (await see(p.a, id)).files[0].id, path = `${id}/${file}`, put = c => c.storage.from("order-files").upload(path, new Blob(["%PDF"], { type: "application/pdf" }), { contentType: "application/pdf", upsert: true });
  assert.equal((await put(p.a.c)).error, null); await fine(p.a.c, "finish_file", { p_order: id, p_file: file, p_name: "menu.pdf" });
  for (const c of [p.admin.c, p.owner.c]) { assert.equal((await c.storage.from("order-files").createSignedUrl(path, 60)).error, null); assert.ok((await put(c)).error); }
  for (const c of [p.dev.c, p.b.c, await signIn(p.admin, "password")]) assert.ok((await c.storage.from("order-files").createSignedUrl(path, 60)).error);
  await refused(p.admin.c, "drop_file_ask", { p_order: id, p_file: file }, /already sent/);
});

test("tickets are answered, marked urgent, closed and opened again", async () => {
  const id = await fine(p.a.c, "open_ticket", { p_title: "Timing", p_text: "Bot says 8" }), t = async () => (await fine(p.admin.c, "team_tickets")).find(x => x.id === id);
  assert.equal((await t()).answered, false); await fine(p.admin.c, "set_ticket", { p_ticket: id, p_open: null, p_urgent: true }); assert.equal((await t()).urgent, true);
  await fine(p.admin.c, "answer_ticket", { p_ticket: id, p_text: "Fixed" }); await fine(p.admin.c, "set_ticket", { p_ticket: id, p_open: false, p_urgent: null });
  await refused(p.admin.c, "answer_ticket", { p_ticket: id, p_text: "x" }, /closed/); await fine(p.admin.c, "set_ticket", { p_ticket: id, p_open: true, p_urgent: null }); assert.equal((await t()).is_open, true);
});

test("small refunds are for admins, large ones for a super admin, and never more than was paid", async () => {
  const id = await paidOrder(p.a, 40000), payment = (await see(p.a, id)).payments[0].id, ask = n => ({ p_payment: payment, p_amount: n, p_why: "Changed plan" }), open = async () => (await fine(p.admin.c, "team_refunds")).find(r => r.order_id === id && r.status === "asked");
  await refused(p.b.c, "ask_refund", ask(100), /not found/); for (const n of [0, -5, 20001]) await refused(p.a.c, "ask_refund", ask(n), /up to/);
  await fine(p.a.c, "ask_refund", ask(5000)); await refused(p.a.c, "ask_refund", ask(1), /already asked/);
  await fine(p.admin.c, "decide_refund", { p_refund: (await open()).id, p_yes: true, p_answer: "Sent by UPI" });
  await refused(p.a.c, "ask_refund", ask(15001), /up to/); await fine(p.a.c, "ask_refund", ask(15000));
  const big = await open(); assert.equal(big.can_decide, false);
  for (const yes of [true, false]) await refused(p.admin.c, "decide_refund", { p_refund: big.id, p_yes: yes, p_answer: "x" }, /super admin/);
  await fine(p.owner.c, "decide_refund", { p_refund: big.id, p_yes: true, p_answer: "Sent" }); await refused(p.owner.c, "decide_refund", { p_refund: big.id, p_yes: true, p_answer: "Again" }, /already decided/);
  await refused(p.a.c, "ask_refund", ask(1), /up to/);
});

test("a bot taken off sale cannot be ordered", async () => {
  await fine(p.admin.c, "set_bot_sale", { p_bot: "rent-reminder", p_on: false });
  await refused(p.a.c, "place_order", { p_bots: ["rent-reminder"] }, /not on sale/);
  await fine(p.admin.c, "set_bot_sale", { p_bot: "rent-reminder", p_on: true }); await fine(p.b.c, "place_order", { p_bots: ["rent-reminder"] });
});

test("every admin action is in the activity log, and clients do not see it", async () => {
  const seen = new Set((await fine(p.admin.c, "read_activity", { p_limit: 200 })).map(r => r.action));
  for (const a of ["quote_sent", "payment_recorded", "order_moved", "work_ready", "order_closed", "refund_returned", "ticket_closed", "bot_off_sale"]) assert.ok(seen.has(a), a);
  assert.ok((await fine(p.a.c, "read_activity", { p_limit: 200 })).every(r => r.area === "account"));
  assert.ok((await fine(p.dev.c, "read_activity", { p_limit: 200 })).every(r => r.area === "technical" || r.actor === "Dev"));
});

test("an admin adds our own agents to the shop, buyers order them, and the order becomes a project", async () => {
  const name = `Desk ${Date.now()}`, data = { name, business: "shop", line: "Replies at night", what: "Answers", before: "Slow", after: "Fast", need: "Price list", tools: "WhatsApp", data: "Orders", fails: "A person takes over", price: "40,000", days: 10, running: 0 }, save = (more, bot) => ({ p_data: { ...data, ...more }, ...(bot && { p_bot: bot }) }), shop = async () => (await fine(p.a.c, "shop_agents")).find(a => a.name === name);
  for (const c of [p.a.c, newClient()]) await refused(c, "save_shop_agent", save()); for (const [more, like] of [[{ line: "" }, /Still to fill in/], [{ price: 10 }, /price/], [{ demo: "http://x" }, /https/], [{ business: "x" }, /business type/], [{ name: "Order-taking Agent" }, /already has this name/]]) await refused(p.admin.c, "save_shop_agent", save(more), like);
  const both = await Promise.all([1, 2].map(() => p.admin.c.rpc("save_shop_agent", save()))); assert.equal(both.filter(r => !r.error).length, 1, "two clicks, one agent"); const bot = both.find(r => !r.error).data; assert.match(bot, /^ez-\d+$/); let a = await shop(); assert.deepEqual([a.bot, a.by, a.ours, a.mine, a.price], [bot, "EzyDhandha", true, false, 40000]); const site = async () => (await fine(newClient(), "website_agents")).find(b => b.id === bot); assert.equal((await site()).name, name, "the website shows it without signing in");
  const o = await fine(p.a.c, "place_order", { p_bots: [bot] }), row = (await fine(p.admin.c, "team_orders")).find(x => x.id === o); assert.equal(row.list_price, 40000); assert.equal(row.list_days, 10); assert.equal(row.builder, null); assert.equal(row.commission, null);
  await fine(p.admin.c, "save_shop_agent", save({ price: 45000 }, bot)); a = await shop(); assert.equal(a.price, 45000); for (const other of ["order-taking", "ag-501", "ez-0"]) await refused(p.admin.c, "save_shop_agent", save({ name: name + "x" }, other), /not found/);
  await fine(p.admin.c, "set_bot_sale", { p_bot: bot, p_on: false }); assert.equal(await shop(), undefined); assert.equal(await site(), undefined); await refused(p.a.c, "place_order", { p_bots: [bot] }, /not on sale/); assert.equal((await fine(p.admin.c, "team_bots")).find(b => b.id === bot).listing.price, 45000);
  await sql("update public.orders set stage = 2, price = 40000, days = 10, accepted_at = now() where id = $1", [o]); assert.equal((await sql("select name from private.projects where order_id = $1", [o]))[0].name, name);
});
