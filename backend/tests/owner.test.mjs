import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db, sql, person, signIn, team, newClient, sessionId } from "./helpers.mjs";

const p = {}, client = async n => { const x = await person(n); return { ...x, c: await signIn(x, "password") }; };
const fine = async (c, f, a) => { const { data, error } = await c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
const refused = async (c, f, a, like) => { const { error } = await c.rpc(f, a); assert.ok(error, `${f} should be refused`); if (like) assert.match(error.message, like); return error; };
const checks = ["demo", "tested", "asks", "says_ai", "data", "off_switch", "cost", "honest"];
const listing = () => ({ name: "Agent " + randomUUID().slice(0, 8), business: "shop", line: "Answers", what: "It answers", demo: "https://demo.example/x", before: "Slow", after: "Fast", need: "Menu", tools: "WhatsApp", data: "Orders", fails: "A person takes over", price: 40000, days: 10, running: 0 });
const details = { p_name: "Bright Bots", p_about: "Chat agents", p_past_work: "", p_portfolio: "https://work.example", p_github: "github.com/bright-bots/shop-bot", p_linkedin: "", p_country: "IN", p_id_kind: "pan", p_legal_name: "Test Person", p_id_number: "ABCDE1234F", p_bank_name: "Test Person", p_account: "000111222333", p_bank_code: "TEST0000001" };
const apply = async x => { await fine(x.c, "save_builder", details); await x.c.storage.from("builder-papers").upload(`${x.id}/identity`, new Blob(["%PDF"], { type: "application/pdf" }), { contentType: "application/pdf", upsert: true }); await fine(x.c, "send_builder"); };
const decide = (x, d, who = p.admin) => fine(who.c, "decide_builder", { p_user: x.id, p_decision: d, p_text: "Not clear" });
const builder = async n => { const x = await client(n); await apply(x); await decide(x, "approve"); return x; };
const send = async (x, id) => { id ??= (await fine(x.c, "new_agents", { p_names: ["New"] }))[0]; await fine(x.c, "save_agent", { p_agent: id, p_draft: listing() }); await fine(x.c, "send_agent", { p_agent: id }); return id; };
const review = async (id, d, who = p.admin) => fine(who.c, "decide_agent", { p_agent: id, p_version: (await fine(p.admin.c, "team_agents")).find(a => a.id === id).version, p_decision: d, p_checks: checks, p_text: d === "approve" ? "" : "Copied photos" });
const found = async x => (await fine(p.owner.c, "find_people", { p_text: x.email }))[0];

// Settings count for everyone, so these run inside a transaction that is thrown away. No other test ever sees them.
async function undone(body) {
  const c = await db.connect(), be = async (x, f, ...v) => {
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: x.id, session_id: await sessionId(x.c), aal: x.secret ? "aal2" : "aal1" })]);
    return (await c.query(`select public.${f}(${v.map((_, i) => "$" + (i + 1)).join(",")}) r`, v)).rows[0].r;
  };
  const no = async (like, ...a) => { await c.query("savepoint s"); await assert.rejects(be(...a), like); await c.query("rollback to s"); };
  try { await c.query("begin"); await body(be, no, c); } finally { await c.query("rollback"); c.release(); }
}

before(async () => { [p.a, p.admin, p.admin2, p.owner, p.owner2, p.dev] = await Promise.all([client("Asha"), team("Admin", "admin"), team("Admin two", "admin"), team("Owner", "super_admin"), team("Owner two", "super_admin"), team("Dev", "developer")]); p.b = await builder("Bina"); });
after(() => db.end());

test("only super admins can use these functions", async () => {
  const id = p.a.id, jobs = [["set_powers", { p_user: p.admin2.id, p_powers: ["orders"] }], ["reset_code", { p_user: p.admin2.id }], ["find_people", { p_text: "asha" }], ["list_blocked"], ["block_person", { p_user: id, p_reason: "x" }], ["unblock_person", { p_user: id }], ["read_settings"],
    ["set_money_rules", { p_commission: 0, p_refund_limit: 1, p_payout_days: 1 }], ["set_switch", { p_key: "orders_open", p_on: false }], ["set_notice", { p_text: "x" }], ["list_appeals"], ["decide_appeal", { p_appeal: 1, p_yes: true, p_text: "x" }], ["business_numbers"], ["owner_numbers"], ["send_strike", { p_user: p.admin2.id, p_reason: "x" }], ["take_back_strike", { p_strike: 1 }]];
  for (const c of [newClient(), p.a.c, p.b.c, p.admin.c, p.dev.c, await signIn(p.owner, "password")]) for (const [f, a] of jobs) assert.equal((await refused(c, f, a)).code, "42501", f);
  assert.equal((await refused(newClient(), "site_status")).code, "42501");
  for (const t of ["appeals", "blocked_people"]) assert.equal((await p.owner.c.from(t).select("*")).error?.code, "42501");
});

test("an admin can do only the kinds of work they were given, from the next click", async () => {
  const x = await team("Helper", "admin"), order = await fine(p.a.c, "place_order", { p_bots: [(await sql("select id from public.bots where builder_id is null and not hidden limit 1"))[0].id] });
  const work = { orders: [["team_orders"], ["team_refunds"], ["team_order_messages", { p_order: order }], ["reply_order", { p_order: order, p_text: "Hello" }]], reviews: [["team_builders"], ["team_agents"], ["team_payouts"], ["team_bots"]], support: [["team_tickets"]] };
  for (const only of Object.keys(work)) {
    await fine(p.owner.c, "set_powers", { p_user: x.id, p_powers: [only] }); assert.deepEqual((await fine(x.c, "my_access")).powers, [only]);
    for (const [k, list] of Object.entries(work)) for (const [f, a] of list) k === only ? await fine(x.c, f, a) : assert.equal((await refused(x.c, f, a)).code, "42501", `${only} ${f}`);
    const paper = (await x.c.storage.from("builder-papers").createSignedUrl(`${p.b.id}/identity`, 60)).error; assert.equal(!paper, only === "reviews");
    only === "reviews" ? await refused(x.c, "team_clients") : await fine(x.c, "team_clients");
  }
  for (const bad of [[], ["everything"], null, ["orders", null]]) await refused(p.owner.c, "set_powers", { p_user: x.id, p_powers: bad }, /at least one/);
  await refused(p.owner.c, "set_powers", { p_user: p.dev.id, p_powers: ["orders"] }, /not an admin/); await refused(p.owner.c, "set_powers", { p_user: p.owner.id, p_powers: ["orders"] }, /your own/);
});

test("an invite carries the chosen work", async () => {
  const x = await client("Joins"), t = await fine(p.owner.c, "create_invite", { p_email: x.email, p_role: "admin", p_powers: ["support"] });
  await refused(p.owner.c, "create_invite", { p_email: x.email, p_role: "admin", p_powers: [] }, /at least one/);
  await fine(x.c, "accept_invite", { p_token: t }); assert.deepEqual((await fine(x.c, "my_access")).powers, ["support"]);
});

test("a lost phone is reset by another super admin only", async () => {
  const x = await team("Lost phone", "admin"); await refused(p.owner.c, "reset_code", { p_user: p.owner.id }, /your own/); await fine(p.owner.c, "reset_code", { p_user: x.id });
  await refused(x.c, "system_status"); await refused(p.owner.c, "reset_code", { p_user: x.id }, /no phone code/);
  const again = { ...x, secret: undefined }, c = await signIn(again); assert.equal(await fine(c, "touch_team_session"), "ok");
});

test("a blocked person is out at once and cannot come back until unblocked", async () => {
  const x = await client("Trouble"), other = await signIn(x, "password"); assert.equal((await found(x)).block, null);
  await refused(p.owner.c, "block_person", { p_user: x.id, p_reason: " " }, /why/); await refused(p.owner.c, "block_person", { p_user: p.owner.id, p_reason: "x" }, /yourself/); await refused(p.owner.c, "block_person", { p_user: randomUUID(), p_reason: "x" }, /not found/);
  await fine(p.owner.c, "block_person", { p_user: x.id, p_reason: "Fake orders" }); await refused(p.owner.c, "block_person", { p_user: x.id, p_reason: "again" }, /already/);
  for (const c of [x.c, other]) { await refused(c, "my_orders"); assert.ok((await c.auth.refreshSession()).error); }
  const { error } = await newClient().auth.signInWithPassword({ email: x.email, password: x.password }); assert.equal(error?.code, "user_banned");
  assert.equal((await found(x)).block.reason, "Fake orders"); assert.ok((await fine(p.owner.c, "list_blocked")).some(b => b.id === x.id));
  await fine(p.owner.c, "unblock_person", { p_user: x.id }); await refused(p.owner.c, "unblock_person", { p_user: x.id }, /not blocked/); assert.deepEqual(await fine(await signIn(x, "password"), "my_orders"), []);
});

test("blocking a builder stops their shop, new approvals and money", async () => {
  const x = await builder("Blocked builder"), id = await send(x); await review(id, "approve"); const next = await send(x);
  const shop = async () => (await fine(p.a.c, "shop_agents")).some(a => a.id === id); assert.ok(await shop());
  await fine(p.owner.c, "block_person", { p_user: x.id, p_reason: "Copied work" }); assert.ok(!(await shop())); await refused(p.a.c, "place_order", { p_bots: [`ag-${id}`] });
  await refused(p.admin.c, "decide_agent", { p_agent: next, p_version: 1, p_decision: "approve", p_checks: checks }, /blocked/); await refused(p.admin.c, "prepare_payout", { p_builder: x.id, p_amount: 1 }, /blocked/);
  await fine(p.owner.c, "unblock_person", { p_user: x.id }); assert.ok(!(await shop()), "stays paused until the builder says so");
});

test("two super admins cannot block each other at the same moment", async () => {
  const [a, b] = await Promise.all([team("Left", "super_admin"), team("Right", "super_admin")]);
  const r = await Promise.all([a.c.rpc("block_person", { p_user: b.id, p_reason: "x" }), b.c.rpc("block_person", { p_user: a.id, p_reason: "x" })]); assert.equal(r.filter(x => !x.error).length, 1);
});

test("people are found by name, email or business, never as a full list", async () => {
  for (const t of ["", "ab", null]) await refused(p.owner.c, "find_people", { p_text: t }, /3 letters/);
  assert.equal((await found(p.a)).name, "Asha"); assert.deepEqual(await fine(p.owner.c, "find_people", { p_text: "%%%" }), []); assert.ok(!JSON.stringify(await found(p.b)).includes("000111222333"));
});

test("new money rules count for new orders only", () => undone(async (be, no, c) => {
  const id = await send(p.b); await review(id, "approve"); const bots = [`ag-${id}`], rule = async o => (await c.query("select commission, payout_days from public.orders where id = $1", [o])).rows[0];
  const old = await be(p.a, "place_order", bots); await be(p.owner, "set_money_rules", 20, 9000, 14); const now = await be(p.a, "place_order", bots);
  assert.deepEqual(await rule(old), { commission: 15, payout_days: 7 }); assert.deepEqual(await rule(now), { commission: 20, payout_days: 14 });
  assert.equal((await be(p.b, "my_builder")).commission, 20); assert.equal((await be(p.owner, "read_settings")).refund_limit, 9000);
  const { rows } = await c.query("select details from public.activity_log where action = 'rule_changed' order by id desc limit 3"); assert.ok(rows.some(r => r.details.rule === "commission" && r.details.from === "15" && r.details.to === "20"));
  for (const bad of [[51, 1, 1], [-1, 1, 1], [1, -1, 1], [1, 1000001, 1], [1, 1, 61], [null, 1, 1]]) await no(/Enter/, p.owner, "set_money_rules", ...bad);
}));

test("the refund limit counts at once", () => undone(async (be, no, c) => {
  const [{ id: bot }] = await sql("select id from public.bots where builder_id is null and not hidden limit 1"), o = await be(p.a, "place_order", [bot]);
  await c.query("update public.orders set stage = 2, price = 9000, days = 5, accepted_at = now() where id = $1", [o]);
  const { rows: [r] } = await c.query("with q as (insert into public.payments (order_id, half, amount) values ($1, 1, 4500) returning id) insert into public.refunds (payment_id, amount, why) select id, 2000, 'x' from q returning id", [o]);
  await be(p.owner, "set_money_rules", 15, 1000, 7); await no(/above your limit/, p.admin, "decide_refund", r.id, true, "Sent"); await be(p.owner, "decide_refund", r.id, true, "Sent");
}));

test("the switches stop new orders and new builders, and nothing else", () => undone(async (be, no) => {
  const [{ id: bot }] = await sql("select id from public.bots where builder_id is null and not hidden limit 1"), x = await client("Wants to build"), y = await client("Fixing"); await apply(y); await decide(y, "changes");
  await be(p.a, "place_order", [bot]); await be(p.owner, "set_switch", "orders_open", false); await no(/not taking new orders/, p.a, "place_order", [bot]); assert.equal((await be(p.a, "site_status")).orders_open, false); await be(p.a, "my_orders");
  await be(p.owner, "set_switch", "orders_open", true); await be(p.a, "place_order", [bot]);
  await be(p.owner, "set_switch", "builders_open", false); await no(/not taking new sellers/, x, "save_builder", ...Object.values(details)); assert.equal((await be(x, "my_builder")).applications_open, false); await be(y, "save_builder", ...Object.values(details)); await be(y, "send_builder");
  await no(/not found/, p.owner, "set_switch", "commission", true);
}));

test("a notice reaches everyone and can be taken away", () => undone(async (be, no) => {
  await be(p.owner, "set_notice", " Closed on Friday "); assert.equal((await be(p.a, "site_status")).notice, "Closed on Friday"); await no(/200/, p.owner, "set_notice", "x".repeat(201));
  await be(p.owner, "set_notice", ""); assert.equal((await be(p.b, "site_status")).notice, "");
}));

test("a rejected application can be appealed once, and yes only reopens it", async () => {
  const x = await client("Appeals"); await refused(x.c, "send_appeal", { p_text: "Please" }, /nothing to look at/); await apply(x); await refused(x.c, "send_appeal", { p_text: "Please" }, /nothing/); await decide(x, "reject");
  await refused(x.c, "send_appeal", { p_text: " " }, /why/); const both = await Promise.all([1, 2].map(() => x.c.rpc("send_appeal", { p_text: "I have new work" }))); assert.equal(both.filter(r => !r.error).length, 1);
  const a = (await fine(p.owner.c, "list_appeals")).find(q => q.email === x.email); assert.equal(a.no_by, "Admin"); assert.equal(a.no_why, "Not clear"); assert.ok(!JSON.stringify(a).includes("ABCDE1234F"));
  await refused(p.owner.c, "decide_appeal", { p_appeal: a.id, p_yes: true, p_text: "" }, /answer/); await fine(p.owner.c, "decide_appeal", { p_appeal: a.id, p_yes: true, p_text: "Add the new links" }); await refused(p.owner2.c, "decide_appeal", { p_appeal: a.id, p_yes: false, p_text: "No" }, /already/);
  const m = await fine(x.c, "my_builder"); assert.equal(m.status, "changes"); assert.equal(m.open, false); assert.equal(m.answer, "Add the new links"); assert.equal(m.appeal.status, "opened");
  await fine(x.c, "send_builder"); await decide(x, "reject"); await refused(x.c, "send_appeal", { p_text: "Again" }, /only once/);
});

test("a rejected agent can be appealed, but never decided by the one who said no", async () => {
  const x = await builder("Agent appeal"), id = await send(x); await review(id, "reject", p.owner); await refused(p.b.c, "send_appeal", { p_text: "Mine", p_agent: id }, /not found/); await fine(x.c, "send_appeal", { p_text: "These are my own photos", p_agent: id });
  const get = async who => (await fine(who.c, "list_appeals")).find(q => q.agent_id === id), a = await get(p.owner); assert.equal(a.can_decide, false); assert.equal((await get(p.owner2)).can_decide, true); assert.equal(a.no_why, "Copied photos");
  await refused(p.owner.c, "decide_appeal", { p_appeal: a.id, p_yes: true, p_text: "Ok" }, /first answer/); await fine(p.owner2.c, "decide_appeal", { p_appeal: a.id, p_yes: true, p_text: "Say where they are from" });
  const mine = (await fine(x.c, "my_agents")).find(q => q.id === id); assert.equal(mine.status, "changes"); assert.equal(mine.is_live, false); assert.equal(mine.appeal.status, "opened"); await send(x, id); await review(id, "approve");
  const no = await send(x); await review(no, "reject"); await fine(x.c, "send_appeal", { p_text: "Please", p_agent: no }); await fine(p.owner.c, "decide_appeal", { p_appeal: (await fine(p.owner.c, "list_appeals")).find(q => q.agent_id === no).id, p_yes: false, p_text: "Still copied" });
  assert.equal((await fine(x.c, "my_agents")).find(q => q.id === no).status, "rejected"); await refused(x.c, "save_agent", { p_agent: no, p_draft: listing() }, /not accepted/);
});

test("the business numbers add up", () => undone(async (be, no, c) => {
  await c.query("set transaction isolation level repeatable read"); // Other tests record payments at the same time.
  const id = await send(p.b); await review(id, "approve"); const x = await client("First order"), before = await be(p.owner, "business_numbers"); assert.equal(before.months.length, 6);
  const o = await be(x, "place_order", [`ag-${id}`]); await c.query("update public.orders set stage = 7, price = 10000, days = 5, accepted_at = now(), ready_at = now(), work_accepted_at = now(), live_at = now() where id = $1", [o]);
  await c.query("insert into public.payments (order_id, half, amount) values ($1, 1, 5000), ($1, 2, 5000)", [o]); await c.query("insert into public.refunds (payment_id, amount, why, status, decided_at) select id, 1000, 'x', 'returned', now() from public.payments where order_id = $1 and half = 1", [o]);
  const [m] = (await be(p.owner, "business_numbers")).months, [w] = before.months, up = k => m[k] - w[k]; assert.deepEqual(["received", "returned", "commission", "orders", "clients"].map(up), [10000, 1000, 1350, 1, 1]);
  const late = await be(x, "place_order", [`ag-${id}`]); await c.query("update public.orders set due_on = current_date - 3 where id = $1", [late]); assert.equal((await be(p.owner, "business_numbers")).late, before.late + 1);
}));

test("every super admin action is in the log, and the log can be filtered", async () => {
  const mine = await fine(p.owner.c, "read_activity", { p_limit: 200, p_area: "owner" }); assert.ok(mine.every(r => r.area === "owner")); for (const a of ["powers_set", "code_reset", "person_blocked", "person_unblocked", "appeal_opened"]) assert.ok(mine.some(r => r.action === a), a);
  const older = await fine(p.owner.c, "read_activity", { p_limit: 5, p_area: "owner", p_before: mine[4].id }); assert.equal(older[0].id, mine[5].id);
  assert.ok((await fine(p.admin.c, "read_activity", { p_area: "owner" })).every(r => r.actor === "Admin"));
});

test("a strike reaches only the person and the super admins", async () => {
  const x = await team("Late Lee", "developer"), send = (who, reason, c = p.owner.c) => c.rpc("send_strike", { p_user: who, p_reason: reason }), mine = async c => (await fine(c, "team_strikes")).filter(s => s.user === x.id);
  for (const [who, why, like] of [[p.owner.id, "x", /yourself/], [p.owner2.id, "x", /only for admins/], [p.a.id, "x", /only for admins/], [p.b.id, "x", /only for admins/], [x.id, " ", /what went wrong/], [x.id, "x".repeat(501), /under 500/]]) await refused(p.owner.c, "send_strike", { p_user: who, p_reason: why }, like);
  const both = await Promise.all([send(x.id, "Missed two dates"), send(x.id, "No proof", p.owner2.c)]); assert.ok(both.every(r => !r.error));
  const got = (await fine(x.c, "team_notifications")).filter(n => /^You got strike [12]: /.test(n.body)); assert.deepEqual(got.map(n => n.body.slice(15, 16)).sort(), ["1", "2"], "each has its own number"); assert.equal(got[0].href, `/developers/${x.id}`);
  assert.equal((await mine(x.c)).length, 2); assert.equal((await mine(p.owner.c)).length, 2); for (const c of [p.admin.c, p.dev.c]) { assert.equal((await mine(c)).length, 0); assert.doesNotMatch(JSON.stringify([await fine(c, "team_notifications"), await fine(c, "read_activity"), await fine(c, "work_log")]), /Missed two dates/); }
  assert.equal((await fine(p.owner.c, "owner_numbers")).team.find(m => m.id === x.id).strikes, 2);
  const first = (await mine(x.c))[0].id, back = await Promise.all([p.owner, p.owner2].map(o => o.c.rpc("take_back_strike", { p_strike: first }))); assert.equal(back.filter(r => !r.error).length, 1); assert.equal((await mine(x.c)).length, 1); assert.equal((await fine(x.c, "team_notifications")).filter(n => n.body === "A strike was taken back").length, 1);
});

test("visits are counted only with the key, and only as a number", async () => {
  const n = async () => (await sql("select coalesce(sum(visits), 0)::int v, coalesce(sum(fresh), 0)::int f from private.visits"))[0], a = await n();
  assert.equal(await fine(newClient(), "count_visit", { p_key: "wrong", p_fresh: true }), false); for (const f of [true, false, null]) assert.equal(await fine(newClient(), "count_visit", { p_key: "only-for-this-computer", p_fresh: f }), true);
  const b = await n(); assert.ok(b.v >= a.v + 3 && b.f >= a.f + 1); const { visits } = await fine(p.owner.c, "owner_numbers"); assert.equal(visits.days.length, 7); assert.ok(visits.today >= 3 && visits.month >= visits.today && visits.days.at(-1).n >= 3);
});

test("the numbers follow an order from the quote to the handover", async () => {
  const bots = (await sql("select id from public.bots where builder_id is null and not hidden order by id limit 2")).map(b => b.id), buy = () => fine(p.a.c, "place_order", { p_bots: bots }), quote = o => fine(p.admin.c, "send_quote", { p_order: o, p_price: 1000, p_days: 5, p_scope: "Work" }), all = () => fine(p.owner.c, "owner_numbers"), state = async o => (await all()).refused.find(q => q.order === o)?.state;
  const o = await buy(); assert.equal(await state(o), undefined, "no quote yet"); await quote(o); assert.equal(await state(o), "waiting"); await fine(p.a.c, "ask_change", { p_order: o, p_text: "Cheaper" }); assert.equal(await state(o), "change"); await quote(o); await fine(p.a.c, "accept_quote", { p_order: o, p_price: 1000 }); assert.equal(await state(o), undefined);
  const no = await buy(); await quote(no); await fine(p.admin.c, "close_order", { p_order: no, p_reason: "Too expensive" }); const q = (await all()).refused.find(x => x.order === no); assert.deepEqual([q.state, q.reason, q.price], ["closed", "Too expensive", 1000]);
  const built = async () => (await all()).building.filter(b => b.order === o).map(b => b.stage); assert.deepEqual(await built(), []); await fine(p.admin.c, "record_payment", { p_order: o, p_half: 1, p_method: "UPI" }); assert.deepEqual(await built(), [2, 2], "both agents of the order");
  const pay = (await sql("select id from public.payments where order_id = $1", [o]))[0].id; await refused(p.a.c, "ask_refund", { p_payment: pay, p_amount: 10, p_why: "x", p_cause: "made up" }, /Choose the reason/); const late = (await all()).causes.late ?? 0; await fine(p.a.c, "ask_refund", { p_payment: pay, p_amount: 10, p_why: "Weeks late", p_cause: "late" }); assert.ok(((await all()).causes.late ?? 0) >= late + 1);
  const done = (await all()).delivered; await sql("update public.orders set stage = 7, live_at = now(), work_accepted_at = now() where id = $1", [o]); const z = await all(); assert.deepEqual(z.building.filter(b => b.order === o), []); assert.ok(z.delivered >= done + 2); assert.ok(z.delivered_months.at(-1).n >= 2);
  const me = z.team.find(m => m.id === p.admin.id); assert.equal(me.today, true); assert.deepEqual(me.roles, ["admin"]); assert.ok(me.powers.includes("orders")); assert.ok(!z.team.some(m => m.id === p.a.id || m.id === p.b.id));
});
