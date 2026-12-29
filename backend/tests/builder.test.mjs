import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db, sql, person, signIn, team, newClient } from "./helpers.mjs";

const p = {}, client = async n => { const x = await person(n); return { ...x, c: await signIn(x, "password") }; };
const fine = async (c, f, a) => { const { data, error } = await c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
const refused = async (c, f, a, like) => { const { error } = await c.rpc(f, a); assert.ok(error, `${f} should be refused`); if (like) assert.match(error.message, like); return error; };
const details = { p_name: "Bright Bots", p_about: "Chat agents", p_past_work: "", p_portfolio: "https://work.example", p_github: "github.com/bright-bots/shop-bot", p_linkedin: "", p_country: "IN", p_id_kind: "pan", p_legal_name: "Test Person", p_id_number: "ABCDE1234F", p_bank_name: "Test Person", p_account: "000111222333", p_bank_code: "TEST0000001" };
const paper = (c, id, body = "%PDF-1") => c.storage.from("builder-papers").upload(`${id}/identity`, new Blob([body], { type: "application/pdf" }), { contentType: "application/pdf", upsert: true });
const apply = async x => { await fine(x.c, "save_builder", details); assert.equal((await paper(x.c, x.id)).error, null); await fine(x.c, "send_builder"); };
const builder = async n => { const x = await client(n); await apply(x); await fine(p.admin.c, "decide_builder", { p_user: x.id, p_decision: "approve" }); return x; };
const listing = (o = {}) => ({ name: "Agent " + randomUUID().slice(0, 8), business: "shop", line: "Answers", what: "It answers", demo: "https://demo.example/x", before: "Slow", after: "Fast", need: "Menu", tools: "WhatsApp", data: "Orders", fails: "A person takes over", price: 40000, days: 10, running: 0, ...o });
const checks = ["demo", "tested", "asks", "says_ai", "data", "off_switch", "cost", "honest"];
const seen = async id => (await fine(p.admin.c, "team_agents")).find(a => a.id === id), mine = async (x, id) => (await fine(x.c, "my_agents")).find(a => a.id === id);
const approve = async (id, o = {}, who = p.admin) => ({ p_agent: id, p_version: (await seen(id)).version, p_decision: "approve", p_checks: checks, ...o });
const sent = async (x, o) => { const id = (await fine(x.c, "new_agents", { p_names: ["New"] }))[0]; await fine(x.c, "save_agent", { p_agent: id, p_draft: listing(o) }); await fine(x.c, "send_agent", { p_agent: id }); return id; };
const live = async (x, o) => { const id = await sent(x, o); await fine(p.admin.c, "decide_agent", await approve(id)); return id; };
const sold = async (agent, price = 40000) => {
  const id = await fine(p.a.c, "place_order", { p_bots: ["ag-" + agent] });
  await sql("update public.orders set stage = 7, price = $2, days = 5, accepted_at = now() - interval '20 days', ready_at = now() - interval '9 days', work_accepted_at = now() - interval '8 days', live_at = now() where id = $1", [id, price]);
  await sql("insert into public.payments (order_id, half, amount, paid_at) values ($1, 1, $2, now() - interval '20 days'), ($1, 2, $3, now() - interval '8 days')", [id, Math.ceil(price / 2), Math.floor(price / 2)]); return id;
};
const refund = async (order, amount) => { const [{ id }] = await sql("insert into public.refunds (payment_id, amount, why) select id, $2, 'x' from public.payments where order_id = $1 and half = 1 returning id", [order, amount]); return id; };
const owed = async x => (await fine(p.admin.c, "team_builders")).find(b => b.id === x.id).owed;
const pay = async (x, amount) => { await fine(p.admin.c, "prepare_payout", { p_builder: x.id, p_amount: amount }); return (await fine(p.owner.c, "team_payouts")).find(y => y.status === "prepared" && y.can_decide && y.amount === amount).id; };

before(async () => { [p.a, p.admin, p.admin2, p.owner, p.dev] = await Promise.all([client("Asha"), team("Admin", "admin"), team("Admin two", "admin"), team("Owner", "super_admin"), team("Dev", "developer")]); p.b = await builder("Bina"); p.c = await builder("Chetan"); });
after(() => db.end());

test("nobody becomes a builder without an application, a paper and an admin's yes", async () => {
  const x = await client("New"), own = { new_agents: { p_names: ["x"] }, my_agents: {}, my_earnings: {}, change_bank: { p_bank_name: "x", p_account: "123456789", p_bank_code: "TEST0000001" }, save_agent: { p_agent: 1, p_draft: {} }, send_agent: { p_agent: 1 }, pause_agent: { p_agent: 1, p_pause: true }, delete_agent: { p_agent: 1 }, take_back_agent: { p_agent: 1 } };
  const closed = async () => { for (const [f, a] of Object.entries(own)) assert.equal((await refused(x.c, f, a)).code, "42501", f); };
  await closed(); for (const bad of [{ p_id_number: "123" }, { p_account: "12" }, { p_bank_code: "X" }, { p_name: " " }]) await refused(x.c, "save_builder", { ...details, ...bad });
  assert.ok((await paper(x.c, x.id)).error, "no paper before details"); await fine(x.c, "save_builder", details); await refused(x.c, "send_builder", {}, /identity paper/);
  assert.ok((await paper(x.c, p.b.id)).error); assert.equal((await paper(x.c, x.id)).error, null); await fine(x.c, "send_builder"); await closed();
  assert.equal((await fine(x.c, "my_builder")).id_number, details.p_id_number); assert.ok(!JSON.stringify(await fine(x.c, "my_builder")).includes(details.p_account));
  await refused(x.c, "save_builder", details, /already sent/); assert.ok((await paper(x.c, x.id, "other")).error);
  await refused(p.admin.c, "decide_builder", { p_user: x.id, p_decision: "changes", p_text: "" }, /why/); await fine(p.admin.c, "decide_builder", { p_user: x.id, p_decision: "changes", p_text: "Blurred" });
  await fine(x.c, "save_builder", { ...details, p_account: "" }); await fine(x.c, "send_builder"); await closed();
  await fine(p.admin.c, "decide_builder", { p_user: x.id, p_decision: "approve" }); assert.deepEqual(await fine(x.c, "my_agents"), []);
});

test("a paper swapped after sending is not approved", async () => {
  const x = await client("Swap"); await fine(x.c, "save_builder", details); await paper(x.c, x.id);
  const { data } = await x.c.storage.from("builder-papers").createSignedUploadUrl(`${x.id}/identity`, { upsert: true }); await fine(x.c, "send_builder");
  await x.c.storage.from("builder-papers").uploadToSignedUrl(`${x.id}/identity`, data.token, new Blob(["swap"], { type: "application/pdf" }), { contentType: "application/pdf" });
  const [{ same }] = await sql("select s.version is not distinct from b.paper_version as same from storage.objects s join public.builders b on s.name = b.user_id || '/identity' where b.user_id = $1", [x.id]);
  if (!same) await refused(p.admin.c, "decide_builder", { p_user: x.id, p_decision: "approve" }, /changed/);
});

test("portfolio and GitHub links are checked, and reach the admin", async () => {
  const x = await client("Links"), save = async o => (await x.c.rpc("save_builder", { ...details, ...o })).error?.message ?? "saved";
  for (const bad of ["http://work.example", "javascript:alert(1)", "ftp://work.example", "https://work.example/a b", "https://nowhere"]) assert.match(await save({ p_portfolio: bad }), /portfolio link/, bad);
  for (const bad of ["https://gitlab.com/me/repo", "https://github.com.evil.test/me", "https://github.com/", "https://github.com/me/repo?x=1", "https://evil.test/github.com/me"]) assert.match(await save({ p_github: bad }), /GitHub link/, bad);
  for (const bad of ["https://linkedin.com.evil.test/in/me", "https://linkedin.com/", "https://evil.test/linkedin.com/in/me", "http://linkedin.com/in/me"]) assert.match(await save({ p_linkedin: bad }), /LinkedIn link/, bad);
  assert.equal(await save({ p_linkedin: "www.linkedin.com/in/test-person?trk=x" }), "saved"); assert.equal((await fine(x.c, "my_builder")).linkedin, "https://www.linkedin.com/in/test-person");
  await fine(x.c, "save_builder", { ...details, p_portfolio: "work.example/me", p_github: "" }); let me = await fine(x.c, "my_builder"); assert.equal(me.portfolio, "https://work.example/me"); assert.equal(me.github, "");
  await fine(x.c, "save_builder", details); await paper(x.c, x.id); await fine(x.c, "send_builder");
  const row = (await fine(p.admin.c, "team_builders")).find(b => b.id === x.id); assert.equal(row.github, "https://github.com/bright-bots/shop-bot"); assert.equal(row.portfolio, "https://work.example");
});

test("a builder outside India uses another paper and a SWIFT code, and India still needs the PAN", async () => {
  const x = await client("Abroad"), save = async o => (await x.c.rpc("save_builder", { ...details, ...o })).error?.message ?? "saved", abroad = { p_country: "DE", p_id_kind: "passport", p_id_number: "c01x 00t47", p_account: "DE89 3704 0044 0532 0130 00", p_bank_code: "cobadeff" };
  assert.match(await save({ p_country: "" }), /country/); assert.match(await save({ p_id_kind: "passport" }), /PAN card/); assert.match(await save({ ...abroad, p_id_kind: "pan" }), /identity paper/); assert.match(await save({ ...abroad, p_id_number: "<b>" }), /number on your identity paper/);
  assert.match(await save({ ...abroad, p_bank_code: "TEST0000001" }), /SWIFT/); assert.match(await save({ ...abroad, p_account: "12" }), /IBAN/); assert.match(await save({ p_bank_code: "COBADEFF" }), /IFSC/);
  assert.equal(await save(abroad), "saved"); const me = await fine(x.c, "my_builder"); assert.deepEqual([me.country, me.id_kind, me.id_number, me.bank_last, me.bank_code], ["DE", "passport", "C01X00T47", "3000", "COBADEFF"]);
  await paper(x.c, x.id); await fine(x.c, "send_builder"); await fine(p.admin.c, "decide_builder", { p_user: x.id, p_decision: "approve" });
  await refused(x.c, "change_bank", { p_bank_name: "x", p_account: "123456789", p_bank_code: "TEST0000001" }, /SWIFT/); await fine(x.c, "change_bank", { p_bank_name: "x", p_account: "GB29NWBK60161331926819", p_bank_code: "NWBKGB2L" });
});

test("portfolio files are private, stay as sent, and can stand in for a link", async () => {
  const x = await client("Filer"), y = await client("Nosy"), store = c => c.storage.from("builder-work"), put = (c, path, body = "PK") => store(c).upload(path, new Blob([body]), { contentType: "application/zip" });
  await fine(x.c, "save_builder", { ...details, p_portfolio: "" }); await paper(x.c, x.id); await refused(x.c, "send_builder", {}, /portfolio link or at least one file/);
  for (const bad of ["setup.exe", "run.BAT", "a.pdf.lnk"]) await refused(x.c, "start_work_file", { p_name: bad }, /Programs/);
  const id = await fine(x.c, "start_work_file", { p_name: "work.zip" }), path = `${x.id}/${id}`; await refused(x.c, "finish_work_file", { p_file: id }, /did not arrive/); assert.ok((await put(y.c, path)).error); assert.ok((await put(x.c, `${x.id}/other`)).error);
  assert.equal((await put(x.c, path)).error, null); await refused(y.c, "finish_work_file", { p_file: id }); await fine(x.c, "finish_work_file", { p_file: id }); assert.ok((await store(x.c).update(path, new Blob(["swap"]))).error, "a sent file cannot be swapped");
  assert.deepEqual((await fine(x.c, "my_builder")).files.map(f => [f.name, f.size]), [["work.zip", 2]]); const see = async c => (await store(c).createSignedUrl(path, 60)).error;
  assert.equal(await see(x.c), null); assert.equal(await see(p.admin.c), null); for (const c of [y.c, p.dev.c, newClient(), await signIn(p.admin, "password")]) assert.ok(await see(c));
  await refused(x.c, "drop_work_file", { p_file: id }, /could not be removed/); await refused(y.c, "drop_work_file", { p_file: id });
  await fine(x.c, "send_builder"); assert.equal((await fine(p.admin.c, "team_builders")).find(b => b.id === x.id).files[0].name, "work.zip"); await refused(x.c, "start_work_file", { p_name: "b.pdf" }, /right now/); await store(x.c).remove([path]); assert.equal(await see(p.admin.c), null, "nothing is removed while we check");
  await fine(p.admin.c, "decide_builder", { p_user: x.id, p_decision: "approve" }); const more = []; for (let i = 0; i < 9; i++) more.push(await fine(x.c, "start_work_file", { p_name: `${i}.png` })); await refused(x.c, "start_work_file", { p_name: "11.png" }, /10 files/);
  await store(x.c).remove([path]); await fine(x.c, "drop_work_file", { p_file: id }); await refused(x.c, "save_portfolio", { p_portfolio: "", p_github: "", p_linkedin: "" }, /at least one file/); await fine(x.c, "save_portfolio", { p_portfolio: "work.example", p_github: "", p_linkedin: "" });
});

test("several agents are added in one go, up to the limit", async () => {
  const x = await builder("Many"), add = n => ["new_agents", { p_names: n }]; await refused(x.c, ...add([" ", ""]), /at least one/); await refused(x.c, ...add(["One", " one "]), /same name/); await refused(x.c, ...add(["y".repeat(61)]), /Shorten/);
  assert.equal((await fine(x.c, ...add(["One", "", "Two", "Three"]))).length, 3); assert.deepEqual((await fine(x.c, "my_agents")).map(a => a.draft.name), ["Three", "Two", "One"]);
  await refused(x.c, ...add([..."abcdefgh"]), /add 7 more/); await fine(x.c, ...add([..."abcdefg"])); await refused(x.c, ...add(["z"]), /10 agents/);
});

test("the overview counts only paid orders, and matches the earnings page", async () => {
  const x = await builder("Counter"), a = await live(x), b = await live(x), o = await sold(a), row = async id => { const r = await mine(x, id); return [r.orders, r.sold, r.earned]; };
  await fine(p.a.c, "place_order", { p_bots: ["ag-" + b] }); assert.deepEqual(await row(a), [1, 1, 34000]); assert.deepEqual(await row(b), [1, 0, 0]);
  const { sales } = await fine(x.c, "my_earnings"); assert.equal(sales.filter(s => s.ready_on).reduce((n, s) => n + s.share, 0), 34000);
  await sql("insert into public.refunds (payment_id, amount, why, status) select id, amount, 'x', 'returned' from public.payments where order_id = $1", [o]); assert.deepEqual(await row(a), [1, 0, 0]);
});

test("an admin is told when a paper changes after approval", async () => {
  const x = await client("Late swap"), row = async () => (await fine(p.admin.c, "team_builders")).find(b => b.id === x.id); await fine(x.c, "save_builder", details); await paper(x.c, x.id);
  const store = x.c.storage.from("builder-papers"), { data } = await store.createSignedUploadUrl(`${x.id}/identity`, { upsert: true });
  await fine(x.c, "send_builder"); await fine(p.admin.c, "decide_builder", { p_user: x.id, p_decision: "approve" }); assert.equal((await row()).paper_changed, false);
  assert.equal((await store.uploadToSignedUrl(`${x.id}/identity`, data.token, new Blob(["swap"], { type: "application/pdf" }), { contentType: "application/pdf", upsert: true })).error, null);
  assert.equal((await row()).paper_changed, true);
});

test("papers and bank numbers reach only the people who need them", async () => {
  const see = c => c.storage.from("builder-papers").createSignedUrl(`${p.b.id}/identity`, 60);
  for (const c of [p.b.c, p.admin.c, p.owner.c]) assert.equal((await see(c)).error, null);
  for (const c of [p.a.c, p.c.c, p.dev.c, newClient(), await signIn(p.admin, "password")]) assert.ok((await see(c)).error);
  assert.ok(!JSON.stringify(await fine(p.admin.c, "team_builders")).includes(details.p_account));
});

test("an agent goes live only when every check is ticked, by someone else", async () => {
  const id = (await fine(p.b.c, "new_agents", { p_names: ["New"] }))[0]; await refused(p.b.c, "send_agent", { p_agent: id }, /Still to fill in/);
  for (const bad of [{ demo: "http://x" }, { demo: "javascript:alert(1)" }, { price: "abc" }, { price: 1 }, { days: 0 }, { business: "x" }, { name: "x".repeat(61) }]) await refused(p.b.c, "save_agent", { p_agent: id, p_draft: listing(bad) });
  await fine(p.b.c, "save_agent", { p_agent: id, p_draft: { ...listing({ price: "40,000" }), secret: "x" } }); const d = (await mine(p.b, id)).draft; assert.equal(d.price, 40000); assert.equal(d.secret, undefined);
  for (const f of ["save_agent", "send_agent", "delete_agent", "take_back_agent"]) await refused(p.c.c, f, { p_agent: id, ...(f === "save_agent" && { p_draft: {} }) }, /not found/);
  await fine(p.b.c, "send_agent", { p_agent: id }); await refused(p.b.c, "save_agent", { p_agent: id, p_draft: listing() }, /checking/); await refused(p.a.c, "place_order", { p_bots: ["ag-" + id] }, /not on sale/);
  await refused(p.admin.c, "decide_agent", await approve(id, { p_checks: checks.slice(1) }), /every line/); await refused(p.admin.c, "decide_agent", await approve(id, { p_version: 0 }), /Reload/); await refused(p.admin.c, "decide_agent", await approve(id, { p_comments: { name: "Hm" } }), /comments/);
  await fine(p.admin.c, "decide_agent", await approve(id, { p_decision: "changes", p_comments: { price: "Too high", junk: "x" } })); assert.deepEqual((await mine(p.b, id)).comments, { price: "Too high" });
  await fine(p.b.c, "save_agent", { p_agent: id, p_draft: { ...d, price: 30000 } }); await fine(p.b.c, "send_agent", { p_agent: id }); await fine(p.admin.c, "decide_agent", await approve(id));
  assert.equal((await fine(p.a.c, "shop_agents")).find(a => a.id === id).price, 30000); assert.ok(await fine(p.a.c, "place_order", { p_bots: ["ag-" + id] }));
});

test("the live version stays until an update is approved", async () => {
  const id = await live(p.b), shop = async () => (await fine(p.a.c, "shop_agents")).find(a => a.id === id), old = (await shop()).name;
  await fine(p.b.c, "save_agent", { p_agent: id, p_draft: listing({ name: old, price: 55000 }) }); await fine(p.b.c, "send_agent", { p_agent: id }); assert.equal((await shop()).price, 40000);
  await refused(p.admin.c, "decide_agent", await approve(id, { p_decision: "reject", p_text: "No" }), /already live/); await fine(p.admin.c, "decide_agent", await approve(id)); assert.equal((await shop()).price, 55000);
  await fine(p.b.c, "pause_agent", { p_agent: id, p_pause: true }); assert.equal(await shop(), undefined); await refused(p.a.c, "place_order", { p_bots: ["ag-" + id] }, /not on sale/); await fine(p.b.c, "pause_agent", { p_agent: id, p_pause: false });
  await fine(p.admin.c, "set_bot_sale", { p_bot: "ag-" + id, p_on: false }); await fine(p.b.c, "pause_agent", { p_agent: id, p_pause: false }); assert.equal(await shop(), undefined, "a builder cannot undo an admin's stop");
  const copy = (await fine(p.c.c, "new_agents", { p_names: ["New"] }))[0]; await fine(p.c.c, "save_agent", { p_agent: copy, p_draft: listing({ name: old.toUpperCase() }) }); await refused(p.c.c, "send_agent", { p_agent: copy }, /already has this name/);
});

test("an admin who builds cannot check, sell to or pay themselves", async () => {
  const x = p.admin2; await apply(x); await refused(x.c, "decide_builder", { p_user: x.id, p_decision: "approve" }, /own work/); await fine(p.admin.c, "decide_builder", { p_user: x.id, p_decision: "approve" });
  const id = await sent(x); await refused(x.c, "decide_agent", await approve(id), /own work/); await fine(p.admin.c, "decide_agent", await approve(id));
  await refused(x.c, "place_order", { p_bots: ["ag-" + id] }, /own agent/); const o = await fine(p.a.c, "place_order", { p_bots: ["ag-" + id] });
  await refused(x.c, "send_quote", { p_order: o, p_price: 500, p_days: 1, p_scope: "x" }, /own work/); await sold(id); await refused(x.c, "prepare_payout", { p_builder: x.id, p_amount: 34000 }, /own work/);
});

test("a builder's agent is ordered alone and keeps its commission rate", async () => {
  const id = await live(p.c); await refused(p.a.c, "place_order", { p_bots: ["ag-" + id, "order-taking"] }, /on its own/);
  const o = await sold(id); await sql("update private.settings set value = 40 where key = 'commission'");
  try { const s = (await fine(p.c.c, "my_earnings")).sales.find(x => x.order_id === o); assert.equal(s.commission, 6000); assert.equal(s.share, 34000); } finally { await sql("update private.settings set value = 15 where key = 'commission'"); }
  assert.ok((await fine(p.b.c, "my_earnings")).sales.every(x => x.order_id !== o));
});

test("money is owed only after both halves, the client's yes and seven days", async () => {
  const x = await builder("Dina"), id = await live(x), o = await sold(id); assert.equal(await owed(x), 34000);
  for (const [off, on] of [["update public.orders set work_accepted_at = now() - interval '6 days' where id = $1", "update public.orders set work_accepted_at = now() - interval '8 days' where id = $1"], ["update public.payments set paid_at = now() where order_id = $1 and half = 2", "update public.payments set paid_at = now() - interval '8 days' where order_id = $1 and half = 2"], ["update public.orders set work_accepted_at = null where id = $1", "update public.orders set work_accepted_at = now() - interval '8 days' where id = $1"]]) { await sql(off, [o]); assert.equal(await owed(x), 0, off); await sql(on, [o]); }
  const r = await refund(o, 1000); assert.equal(await owed(x), 0, "waits while a refund is open"); await sql("update public.refunds set status = 'declined' where id = $1", [r]); assert.equal(await owed(x), 34000);
  await sql("delete from public.payments where order_id = $1 and half = 2", [o]); assert.equal(await owed(x), 0);
});

test("one person prepares a payout, another approves it, and nothing is paid twice", async () => {
  const x = await builder("Esha"), id = await live(x), o = await sold(id);
  await refused(p.admin.c, "prepare_payout", { p_builder: x.id, p_amount: 1 }, /changed/); const y = await pay(x, 34000); await refused(p.admin.c, "prepare_payout", { p_builder: x.id, p_amount: 34000 }, /already on the list/); assert.equal(await owed(x), 0);
  for (const c of [p.admin.c, p.dev.c, x.c]) await refused(c, "decide_payout", { p_payout: y, p_yes: true, p_text: "x" }, /access/);
  assert.equal((await fine(p.owner.c, "team_payouts")).find(v => v.id === y).bank_account, details.p_account); assert.match((await fine(p.admin.c, "team_payouts")).find(v => v.id === y).bank_account, /ending 2333/);
  await fine(p.owner.c, "decide_payout", { p_payout: y, p_yes: false, p_text: "Wait" }); assert.equal(await owed(x), 34000);
  const y2 = await pay(x, 34000); await refused(p.owner.c, "decide_payout", { p_payout: y2, p_yes: true, p_text: " " }, /reference/); const two = await Promise.all([1, 2].map(() => p.owner.c.rpc("decide_payout", { p_payout: y2, p_yes: true, p_text: "UTR1" }))); assert.equal(two.filter(q => !q.error).length, 1);
  assert.equal(await owed(x), 0); assert.equal((await fine(x.c, "my_earnings")).payouts[0].reference, "UTR1");
  const r = await refund(o, 10000); await sql("update public.refunds set status = 'returned' where id = $1", [r]); assert.equal(await owed(x), -8500); await refused(p.admin.c, "prepare_payout", { p_builder: x.id, p_amount: -8500 }, /nothing to pay/);
  await sold(id); assert.equal(await owed(x), 25500); await pay(x, 25500);
  await fine(p.owner.c, "prepare_payout", { p_builder: p.c.id, p_amount: await owed(p.c) }); const own = (await fine(p.owner.c, "team_payouts")).find(v => v.status === "prepared" && !v.can_decide); await refused(p.owner.c, "decide_payout", { p_payout: own.id, p_yes: true, p_text: "x" }, /You prepared/);
});

test("new bank details or a late refund stop a payout", async () => {
  const x = await builder("Farah"), o = await sold(await live(x)), bank = { p_bank_name: "Test Person", p_account: "999888777666", p_bank_code: "TEST0000002" };
  const y = await pay(x, 34000); await fine(x.c, "change_bank", bank); await refused(p.owner.c, "decide_payout", { p_payout: y, p_yes: true, p_text: "x" }, /bank details changed/); await fine(p.owner.c, "decide_payout", { p_payout: y, p_yes: false, p_text: "Bank changed" });
  await refused(p.admin.c, "prepare_payout", { p_builder: x.id, p_amount: 34000 }, /bank details first/); await refused(p.admin.c, "check_bank", { p_user: x.id, p_last: "2333TEST0000001" }, /changed/); await fine(p.admin.c, "check_bank", { p_user: x.id, p_last: "7666TEST0000002" });
  const y2 = await pay(x, 34000); await refund(o, 500); await refused(p.owner.c, "decide_payout", { p_payout: y2, p_yes: true, p_text: "x" }, /refund changed/);
});

test("a removed builder's agents leave the shop at once", async () => {
  const x = await builder("Gita"), id = await live(x); await fine(p.owner.c, "remove_role", { p_user: x.id, p_role: "builder" });
  assert.ok(!(await fine(p.a.c, "shop_agents")).some(a => a.id === id)); await refused(p.a.c, "place_order", { p_bots: ["ag-" + id] }, /not on sale/); await refused(await signIn(x, "password"), "my_agents", {}, /not open/);
});
