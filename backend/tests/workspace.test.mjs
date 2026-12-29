// Projects, tickets, chat and notifications of the team.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db, sql, person, signIn, team, newClient } from "./helpers.mjs";

const p = {}, KEY = "only-for-this-computer", png = new Blob([Buffer.from("iVBORw0KGgo=", "base64")], { type: "image/png" });
const fine = async (c, f, a) => { const { data, error } = await c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
const refused = async (c, f, a, like) => { const { error } = await c.rpc(f, a); assert.ok(error, `${f} should be refused`); if (like) assert.match(error.message, like); return error; };
const word = () => "w" + randomUUID().replace(/[^a-f]/g, "") + "x".repeat(4), day = n => new Date(Date.now() + 5.5 * 36e5 + n * 864e5).toISOString().slice(0, 10);
const add = (name = word(), more) => fine(p.admin.c, "save_project", { p_name: name, p_about: "", p_lead: null, ...more });
const raise = (c, more) => fine(c, "raise_work", ticket(more)), ticket = more => ({ p_type: "custom", p_kind: "Access", p_title: word(), p_details: "", p_project: null, p_assignee: null, p_urgent: false, p_due: null, ...more });
const page = id => fine(p.admin.c, "work_page", { p_work: id }), project = async id => (await fine(p.dev.c, "team_projects")).find(x => x.id === id), news = async (c, like) => (await fine(c, "team_notifications")).filter(n => n.body.includes(like));
async function proof(who, work, send = true) { const id = await fine(who.c, "start_proof", { p_work: work, p_name: "shot.png" }); if (send) assert.equal((await who.c.storage.from("work-proof").upload(`${work}/${id}`, png, { contentType: "image/png" })).error, null); return id; }
// A developer sends the proof, an admin says yes
const finish = async (who, work) => { await fine(who.c, "close_work", close(who, work, [await proof(who, work)])); await fine(p.admin.c, "decide_work", { p_work: work, p_yes: true }); };
const close = (who, work, files, more) => ({ p_work: work, p_note: "Done and checked", p_link: "", p_files: files, ...more });

const staff = more => ({ p_name: "Imran Khan", p_email: "imran@shop.example", p_country: "IN", p_bank_name: "Imran Khan", p_account: "1234 5678 9012", p_bank_code: "hdfc0001234", ...more });
async function newDev(name) { const x = await person(name, ["developer"]), c = await signIn(x); assert.equal(await fine(c, "touch_team_session"), "ok"); return { ...x, c }; }

before(async () => { [p.a, p.seller, p.admin, p.owner, p.dev, p.dev2] = await Promise.all([person("Asha").then(async x => ({ ...x, c: await signIn(x, "password") })), person("Seller", ["builder"]).then(async x => ({ ...x, c: await signIn(x, "password") })), team("Admin", "admin"), team("Owner", "super_admin"), team("Dev one", "developer"), team("Dev two", "developer")]); });
after(() => db.end());

test("only the team can use the workspace, and only with a phone code", async () => {
  const id = randomUUID(), jobs = [["save_project", { p_name: "x", p_about: "", p_lead: null }], ["link_project", { p_project: 1, p_repo: "", p_live: "" }], ["move_project", { p_project: 1, p_from: "live", p_to: "completed" }], ["team_projects"], ["list_errors"], ["raise_work", ticket()], ["move_work", { p_work: 1, p_from: "todo", p_to: "doing" }], ["change_work", { p_work: 1, p_assignee: null, p_urgent: true, p_due: null }],
    ["comment_work", { p_work: 1, p_text: "x" }], ["start_proof", { p_work: 1, p_name: "x" }], ["close_work", close(p.a, 1, [id])], ["reopen_work", { p_work: 1, p_why: "x" }], ["decide_work", { p_work: 1, p_yes: true }], ["ask_project", { p_project: 1 }], ["decide_project", { p_project: 1, p_yes: true }], ["save_group", { p_name: "x", p_people: [id] }], ["delete_group", { p_group: 1 }], ["give_project", { p_project: 1, p_group: null }], ["team_groups"], ["team_strikes"], ["team_avatars"], ["team_work"], ["work_page", { p_work: 1 }], ["proof_place", { p_proof: id }], ["team_people"], ["team_staff", { p_user: id }], ["my_staff"], ["save_staff", staff()], ["work_log"], ["say_chat", { p_room: "all", p_text: "x" }], ["read_chat", { p_room: "all" }], ["chat_rooms"], ["team_notifications"], ["read_team_notifications", { p_upto: 1 }], ["team_badges"]];
  const open = await sql("select proname from pg_proc where pronamespace = 'public'::regnamespace and prosrc like '%private.need_team()%' or prosrc like '%private.need_lead()%' and pronamespace = 'public'::regnamespace"); assert.deepEqual(open.map(r => r.proname).sort(), jobs.map(j => j[0]).filter(f => !f.endsWith("y_staff") && f !== "save_staff").sort(), "every function is in this test");
  for (const c of [newClient(), p.a.c, p.seller.c, await signIn(p.dev, "password")]) await Promise.all(jobs.map(async ([f, a]) => assert.equal((await refused(c, f, a)).code, "42501", f)));
  for (const t of ["projects", "work", "work_notes", "proofs", "chat", "team_news", "staff", "staff_numbers", "groups", "group_people", "strikes", "visits", "company_ids"]) assert.ok((await p.dev.c.schema("private").from(t).select("*")).error);
});

test("a paid order for our own agent becomes a project and follows the order", async () => {
  const o = await fine(p.a.c, "place_order", { p_bots: ["order-taking"] }), of = async () => (await fine(p.dev.c, "team_projects")).find(x => x.order_id === o);
  await fine(p.admin.c, "send_quote", { p_order: o, p_price: 9000, p_days: 5, p_scope: "All" }); await fine(p.a.c, "accept_quote", { p_order: o, p_price: 9000 }); assert.equal(await of(), undefined);
  await fine(p.admin.c, "record_payment", { p_order: o, p_half: 1, p_method: "UPI" }); let x = await of(); assert.equal(x.status, "building"); assert.equal(x.name, "Order-taking Agent"); assert.ok(!JSON.stringify(x).match(/9000|Asha/));
  await refused(p.dev.c, "move_project", { p_project: x.id, p_from: "building", p_to: "live" }, /follows order/);
  await sql("update public.orders set stage = 6 where id = $1", [o]); assert.equal((await of()).status, "testing"); await sql("update public.orders set stage = 7, live_at = now() where id = $1", [o]); assert.equal((await of()).status, "live"); assert.equal((await news(p.dev.c, "is live. Add its GitHub link")).filter(n => n.href === `/projects/${x.id}`).length, 1);
  await refused(p.dev.c, "move_project", { p_project: x.id, p_from: "live", p_to: "completed" }, /GitHub link first/); await fine(p.dev.c, "link_project", { p_project: x.id, p_repo: "github.com/a/b", p_live: "" }); await fine(p.dev.c, "ask_project", { p_project: x.id }); await fine(p.admin.c, "decide_project", { p_project: x.id, p_yes: true });
  x = await of(); assert.equal(x.status, "completed"); assert.equal(x.repo, "https://github.com/a/b"); assert.ok(x.completed_at); await refused(p.dev.c, "link_project", { p_project: x.id, p_repo: "", p_live: "" }, /needs its GitHub link/);
  // Rolled back, so the page tests running beside this one never see a half-made order
  const c = await db.connect(); try { await c.query("begin"); const { rows: [s] } = await c.query("insert into public.orders (business_id, placed_by, builder_id, stage, price, days, accepted_at, commission, payout_days) select business_id, placed_by, $2, 0, 9000, 5, now(), 15, 7 from public.orders where id = $1 returning id", [o, p.seller.id]); await c.query("update public.orders set stage = 3 where id = $1", [s.id]); assert.equal((await c.query("select 1 from private.projects where order_id = $1", [s.id])).rowCount, 0, "an agent seller builds their own agents"); } finally { await c.query("rollback"); c.release(); }
});

test("admins and super admins add projects, developers only move and link them", async () => {
  await refused(p.dev.c, "save_project", { p_name: "x", p_about: "", p_lead: null }, /Only an admin/); await refused(p.admin.c, "save_project", { p_name: "x", p_about: "", p_lead: p.a.id }, /from the team/); await refused(p.admin.c, "save_project", { p_name: " ", p_about: "", p_lead: null }, /name/);
  const id = await add(), id2 = await fine(p.owner.c, "save_project", { p_name: word(), p_about: "", p_lead: null }); assert.ok(id2 > id); await fine(p.owner.c, "save_project", { p_name: "New name", p_about: "For tests", p_lead: p.dev.id, p_project: id }); const x = await project(id); assert.equal(x.name, "New name"); assert.equal(x.lead.name, "Dev one"); assert.equal((await news(p.dev.c, "You now lead New name")).length >= 1, true);
  for (const repo of ["https://gitlab.com/a/b", "https://github.com/a", "javascript:alert(1)", "https://github.com.evil.test/a/b", "https://github.com/a/b\" x"]) await refused(p.dev.c, "link_project", { p_project: id, p_repo: repo, p_live: "" }, /GitHub link/);
  await fine(p.dev.c, "move_project", { p_project: id, p_from: "building", p_to: "live" }); await refused(p.dev2.c, "move_project", { p_project: id, p_from: "building", p_to: "testing" }, /already moved/); await fine(p.dev.c, "link_project", { p_project: id, p_repo: "https://www.github.com/a/b", p_live: "shop.example.com" });
  const w = await raise(p.dev.c, { p_type: "build", p_project: id }); await refused(p.dev.c, "move_project", { p_project: id, p_from: "live", p_to: "completed" }, /open tickets/); await finish(p.dev, w); await refused(p.dev.c, "move_project", { p_project: id, p_from: "live", p_to: "completed" }, /last yes/); await fine(p.admin.c, "move_project", { p_project: id, p_from: "live", p_to: "completed" }); await refused(p.dev.c, "move_project", { p_project: id, p_from: "completed", p_to: "live" }, /last yes/);
  const platform = (await fine(p.dev.c, "team_projects")).find(y => y.is_platform); await refused(p.owner.c, "move_project", { p_project: platform.id, p_from: "live", p_to: "stopped" }, /platform itself/);
});

test("a ticket says what it is, who raised it, who has it and for which project", async () => {
  const id = await add();
  for (const [a, like] of [[{ p_type: "x" }, /type/], [{ p_type: "build" }, /project/], [{ p_type: "error", p_kind: "", p_project: id }, /kind of error/], [{ p_kind: " " }, /type of this ticket/], [{ p_title: "" }, /title/], [{ p_project: 999999999 }, /not found/], [{ p_assignee: p.a.id }, /from the team/], [{ p_assignee: p.seller.id }, /from the team/], [{ p_due: day(-1) }, /today on/]]) await refused(p.dev.c, "raise_work", ticket(a), like);
  const t = word(), w = await raise(p.owner.c, { p_type: "error", p_kind: "Payment", p_title: t, p_project: id, p_assignee: p.dev.id, p_urgent: true, p_due: day(0) }), x = (await fine(p.dev2.c, "team_work")).find(y => y.id === w);
  assert.deepEqual([x.type, x.kind, x.title, x.project_id, x.for.name, x.by.name, x.state, x.urgent, x.due_on], ["error", "Payment", t, id, "Dev one", "Owner", "todo", true, day(0)]); assert.deepEqual((await project(id)).errors, ["Payment"]);
  await fine(p.dev.c, "move_work", { p_work: w, p_from: "todo", p_to: "doing" }); await refused(p.dev2.c, "move_work", { p_work: w, p_from: "todo", p_to: "check" }, /already moved/); await refused(p.dev.c, "move_work", { p_work: w, p_from: "doing", p_to: "done" }, /screenshot/); await refused(p.admin.c, "move_work", { p_work: w, p_from: "doing", p_to: "check" }, /screenshot/);
  await fine(p.admin.c, "change_work", { p_work: w, p_assignee: p.dev2.id, p_urgent: true, p_due: day(0) }); assert.equal((await news(p.dev2.c, `is now yours: ${t}`)).length, 1); await fine(p.dev2.c, "comment_work", { p_work: w, p_text: "On it" }); assert.equal((await news(p.owner.c, `Dev two wrote on DEV-${w}`)).length, 1); assert.equal((await news(p.dev2.c, "Dev two wrote")).length, 0, "not about your own work");
  const log = await fine(p.admin.c, "work_log", { p_project: id }); assert.deepEqual(log.filter(l => l.details.work === String(w)).map(l => [l.action, l.actor]), [["work_given", "Admin"], ["work_moved", "Dev one"], ["work_raised", "Owner"]]); assert.ok((await fine(p.admin.c, "work_log", { p_user: p.dev.id })).every(l => l.actor === "Dev one"));
});

test("a ticket closes only with a screenshot that really arrived and the yes of an admin", async () => {
  const w = await raise(p.dev.c), other = await raise(p.dev.c);
  await refused(p.dev.c, "close_work", close(p.dev, w, []), /screenshot as proof/); await refused(p.dev.c, "close_work", close(p.dev, w, null), /screenshot as proof/); await refused(p.dev.c, "close_work", close(p.dev, w, [randomUUID()]), /did not arrive/); await refused(p.dev.c, "close_work", close(p.dev, w, [await proof(p.dev, w, false)]), /did not arrive/);
  await refused(p.dev.c, "close_work", close(p.dev, w, [await proof(p.dev, other)]), /did not arrive/); await refused(p.dev.c, "close_work", close(p.dev, w, [await proof(p.dev2, w)]), /did not arrive/); const f = await proof(p.dev, w);
  await refused(p.dev.c, "close_work", close(p.dev, w, [f], { p_note: "" }), /what was done/); await refused(p.dev.c, "close_work", close(p.dev, w, [f], { p_link: "https://evil.test/a/b" }), /GitHub link/); await refused(p.dev.c, "close_work", close(p.dev, w, Array(6).fill(0).map(() => randomUUID())), /up to 5/);
  assert.equal(await fine(p.admin.c, "proof_place", { p_proof: f }), null); await fine(p.dev.c, "close_work", close(p.dev, w, [f], { p_link: "https://github.com/a/b/pull/4" })); assert.equal((await page(w)).state, "check"); await refused(p.dev.c, "decide_work", { p_work: w, p_yes: true }, /Only an admin/); await fine(p.admin.c, "decide_work", { p_work: w, p_yes: true });
  const x = await page(w); assert.equal(x.state, "done"); assert.equal(x.closed_by.name, "Dev one"); assert.deepEqual(x.notes.map(n => [n.kind, n.by, n.link, n.proofs.map(y => y.name)]), [["sent", "Dev one", "https://github.com/a/b/pull/4", ["shot.png"]], ["approved", "Admin", "", []]]); await refused(p.dev.c, "close_work", close(p.dev, w, [f]), /closed/);
  assert.equal(await fine(p.admin.c, "proof_place", { p_proof: f }), `${w}/${f}`); assert.equal((await p.admin.c.storage.from("work-proof").download(`${w}/${f}`)).error, null);
  for (const c of [p.a.c, p.seller.c, newClient()]) assert.ok((await c.storage.from("work-proof").download(`${w}/${f}`)).error); assert.ok((await p.dev.c.storage.from("work-proof").upload(`${w}/${f}`, png, { upsert: true, contentType: "image/png" })).error, "proof cannot be changed later"); await p.dev.c.storage.from("work-proof").remove([`${w}/${f}`]); assert.equal((await p.admin.c.storage.from("work-proof").download(`${w}/${f}`)).error, null, "or taken away");
  const h = await proof(p.dev, other, false); assert.ok((await p.dev.c.storage.from("work-proof").upload(`${other}/${h}`, new Blob(["<script>"]), { contentType: "text/html" })).error);
  await refused(p.dev2.c, "reopen_work", { p_work: w, p_why: "" }, /why/); await fine(p.dev2.c, "reopen_work", { p_work: w, p_why: "It is back" }); const y = await page(w); assert.equal(y.state, "todo"); assert.equal(y.closed_at, null); assert.deepEqual(y.notes.map(n => n.kind), ["sent", "approved", "opened"]);
});

test("a recorded error shows in the platform project, gets one ticket, and is fixed when that closes", async () => {
  const w = word(), tell = () => fine(newClient(), "report_error", { p_key: KEY, p_source: "page", p_page: "/account", p_message: w }); await tell(); const mine = async () => (await fine(p.dev.c, "list_errors")).find(e => e.message === w), platform = async () => (await fine(p.dev.c, "team_projects")).find(x => x.is_platform), e = await mine(), n = (await platform()).errors.length; assert.ok(n >= 1);
  const both = await Promise.all([p.dev, p.dev2].map(x => x.c.rpc("raise_work", ticket({ p_type: "error", p_kind: "Slow", p_error: e.id })))); assert.equal(both.filter(r => !r.error).length, 1, "one ticket each"); const id = both.find(r => !r.error).data; assert.equal((await mine()).work, id); assert.equal((await platform()).errors.length, n, "counted once"); assert.equal((await page(id)).error.message, w);
  await fine(p.dev.c, "close_work", close(p.dev, id, [await proof(p.dev, id)])); assert.equal((await mine()).fixed_at, null, "not fixed before the yes"); await fine(p.owner.c, "decide_work", { p_work: id, p_yes: true }); assert.equal((await mine()).fixed_by, "Dev one"); await refused(p.dev.c, "raise_work", ticket({ p_type: "error", p_kind: "Slow", p_error: e.id }), /already fixed/); await tell(); assert.equal((await mine()).came_back, true); const again = await raise(p.dev.c, { p_type: "error", p_kind: "Slow", p_error: e.id });
  await fine(p.dev.c, "reopen_work", { p_work: id, p_why: "Same" }); assert.equal((await page(id)).error, null); assert.equal((await page(again)).error.message, w);
});

test("the chat reaches the right people and nobody else", async () => {
  const id = await add(), say = (who, room, text) => fine(who.c, "say_chat", { p_room: room, p_text: text }), read = async (who, room, after) => (await fine(who.c, "read_chat", { p_room: room, ...(after && { p_after: after }) })).map(m => m.body), unread = async (who, room) => (await fine(who.c, "chat_rooms")).find(r => r.room === room).unread, w = word();
  await say(p.dev, `u${p.dev2.id}`, w); assert.equal(await unread(p.dev2, `u${p.dev.id}`), 1); assert.equal(await unread(p.dev, `u${p.dev2.id}`), 0); assert.deepEqual(await read(p.dev2, `u${p.dev.id}`), [w]); assert.equal(await unread(p.dev2, `u${p.dev.id}`), 0); await say(p.dev2, `u${p.dev.id}`, "Yes"); assert.deepEqual(await read(p.dev, `u${p.dev2.id}`), [w, "Yes"]);
  for (const who of [p.admin, p.owner]) for (const room of ["all", `p${id}`, `u${p.dev.id}`, `u${p.dev2.id}`]) assert.ok(!(await read(who, room)).includes(w), "private means private");
  await say(p.owner, `p${id}`, "Hello @dev ONE, look"); assert.deepEqual(await read(p.admin, `p${id}`), ["Hello @dev ONE, look"]); assert.ok((await news(p.dev.c, "Owner mentioned you")).some(n => n.href === `/chat/p${id}`)); assert.equal((await news(p.dev2.c, "Owner mentioned you")).length, 0);
  const [m] = await fine(p.dev2.c, "read_chat", { p_room: `p${id}` }); assert.deepEqual(await read(p.dev2, `p${id}`, m.id), []); assert.equal(m.by, "Owner"); assert.equal(m.mine, false);
  for (const room of ["", "x", "p999999999", `u${p.a.id}`, `u${p.seller.id}`, `u${p.dev.id}`, "p1 or true", null]) await refused(p.dev.c, "say_chat", { p_room: room, p_text: "x" }, /not found/); await refused(p.dev.c, "say_chat", { p_room: "all", p_text: "x".repeat(2001) }, /2000/); await refused(p.dev.c, "say_chat", { p_room: "all", p_text: "  " }, /first/);
});

test("notifications are your own, and reading them clears the number", async () => {
  const t = word(), w = await raise(p.admin.c, { p_title: t, p_assignee: p.dev.id }); for (const who of [p.owner, p.dev, p.dev2]) assert.equal((await news(who.c, t)).length, 1); assert.equal((await news(p.admin.c, t)).length, 0); const [n] = await news(p.dev.c, t); assert.equal(n.by, "Admin"); assert.equal(n.href, `/board/${w}`); assert.equal(n.fresh, true); assert.ok((await fine(p.dev.c, "team_badges")).notifications >= 1);
  await fine(p.dev.c, "read_team_notifications", { p_upto: n.id }); assert.equal((await news(p.dev.c, t))[0].fresh, false); assert.equal((await news(p.dev2.c, t))[0].fresh, true, "still new for others"); assert.ok((await fine(p.dev.c, "team_notifications", { p_before: n.id })).every(x => x.id < n.id));
  const me = (await fine(p.dev.c, "team_people")).find(x => x.is_me); assert.equal(me.name, "Dev one"); assert.ok(me.open >= 1 && me.done >= 1); assert.ok(!JSON.stringify(await fine(p.dev.c, "team_people")).includes("@"), "no email addresses");
});

test("a core developer completes the profile before any work opens", async () => {
  const x = await newDev("Zed Before"), id = await add(), w = await raise(p.admin.c);
  for (const [f, a] of [["team_projects"], ["team_work"], ["team_people"], ["team_badges"], ["list_errors"], ["chat_rooms"], ["team_notifications"], ["work_log"], ["raise_work", ticket()], ["comment_work", { p_work: w, p_text: "x" }], ["start_proof", { p_work: w, p_name: "x" }], ["say_chat", { p_room: "all", p_text: "x" }], ["read_chat", { p_room: "all" }]]) await refused(x.c, f, a, /Complete your profile first/);
  const f = await proof(p.dev, w); assert.ok((await x.c.storage.from("work-proof").download(`${w}/${f}`)).error, "no proof files either");
  await refused(p.admin.c, "raise_work", ticket({ p_assignee: x.id }), /Zed Before has not completed/); await refused(p.admin.c, "change_work", { p_work: w, p_assignee: x.id, p_urgent: false, p_due: null }, /not completed/); await refused(p.admin.c, "save_project", { p_name: "x", p_about: "", p_lead: x.id, p_project: id }, /not completed/);
  const before = await fine(x.c, "my_staff"); assert.equal(before.ready, false); assert.equal(before.employee_id, null); assert.equal(before.email, x.email); assert.equal(await fine(p.admin.c, "team_staff", { p_user: x.id }), null);
  for (const [more, like] of [[{ p_name: " " }, /full name/], [{ p_email: "" }, /email/], [{ p_email: "a b@c.d" }, /Check the email/], [{ p_country: "" }, /country/], [{ p_country: null }, /country/], [{ p_bank_name: "" }, /name on the bank/], [{ p_account: "" }, /account number/], [{ p_account: "12ab" }, /account number/], [{ p_bank_code: "HDFC" }, /IFSC/], [{ p_country: "AE" }, /SWIFT/]]) await refused(x.c, "save_staff", staff(more), like);
  assert.equal((await fine(x.c, "my_staff")).ready, false); const ids = await Promise.all([1, 2].map(() => fine(x.c, "save_staff", staff({ p_name: "Zed Khan" })))); assert.equal(ids[0], ids[1], "two clicks, one ID"); assert.match(ids[0], /^EZY-ZED-\d{2,}$/);
  await fine(x.c, "team_projects"); const t = await raise(p.admin.c, { p_assignee: x.id }); assert.ok(t); assert.ok((await news(p.admin.c, ids[0])).some(n => n.href === `/developers/${x.id}`)); assert.equal((await news(p.dev.c, ids[0])).length, 0, "only leads are told");
});

test("employee IDs are EZY, the first name and the next number, and never change", async () => {
  const first = "Q" + randomUUID().replace(/[^a-f]/g, "").slice(0, 8), [a, b, c, d] = await Promise.all([first + " One", first + " Two", "José Díaz", "राज"].map(newDev)), up = first.toUpperCase();
  const both = await Promise.all([a, b].map(x => fine(x.c, "save_staff", staff({ p_name: x.name })))); assert.deepEqual(both.sort(), [`EZY-${up}-01`, `EZY-${up}-02`]); assert.match(await fine(c.c, "save_staff", staff({ p_name: c.name })), /^EZY-JOSE-\d+$/); assert.match(await fine(d.c, "save_staff", staff({ p_name: d.name })), /^EZY-TEAM-\d+$/);
  const id = (await fine(a.c, "my_staff")).employee_id; assert.equal(await fine(a.c, "save_staff", staff({ p_name: "Other Name" })), id); assert.equal((await fine(a.c, "my_staff")).name, "Other Name");
  await sql("delete from auth.users where id = $1", [b.id]); const e = await newDev(first); assert.equal(await fine(e.c, "save_staff", staff({ p_name: first })), `EZY-${up}-03`, "a number is never used again");
});

test("bank details reach only the super admin in full", async () => {
  const x = await newDev("Yara Bank"); await fine(x.c, "save_staff", staff({ p_name: x.name })); const me = await fine(x.c, "my_staff"); assert.equal(me.bank_last, "9012"); assert.equal(me.bank_code, "HDFC0001234"); assert.ok(!JSON.stringify(me).includes("123456789012"));
  assert.equal((await fine(p.admin.c, "team_staff", { p_user: x.id })).bank_account, "ending 9012"); assert.equal((await fine(p.owner.c, "team_staff", { p_user: x.id })).bank_account, "123456789012"); await refused(p.dev.c, "team_staff", { p_user: x.id }); for (const c of [p.admin.c, p.owner.c]) await refused(c, "save_staff", staff());
  const seen = JSON.stringify(await fine(p.dev.c, "team_people")); assert.ok(seen.includes(me.employee_id)); assert.ok(!seen.includes("9012") && !seen.includes("imran@shop.example"));
  await fine(x.c, "save_staff", staff({ p_name: x.name, p_account: "" })); assert.equal((await news(p.owner.c, "Yara Bank changed their bank")).length, 0, "nothing changed"); await fine(x.c, "save_staff", staff({ p_name: x.name, p_country: "AE", p_account: "AE07 0331 2345", p_bank_code: "EBILAEAD" }));
  assert.equal((await news(p.owner.c, "Yara Bank changed their bank")).length, 1); assert.equal((await news(p.admin.c, "Yara Bank changed their bank")).length, 0); assert.ok(!JSON.stringify(await sql("select details from public.activity_log where actor_id = $1", [x.id])).includes("0331"), "no numbers in the log");
});

test("deleting a team account at the same moment never stops the work", async () => {
  const x = await team("Leaving", "admin"), c = await db.connect(), t = word();
  try { await c.query("begin"); await c.query("delete from auth.users where id = $1", [x.id]); const w = await Promise.race([raise(p.dev.c, { p_title: t }), new Promise((_, no) => setTimeout(() => no(new Error("It waited for the other change")), 5000))]); assert.ok(w); await c.query("commit"); } finally { await c.query("rollback"); c.release(); }
  assert.equal((await news(p.admin.c, t)).length, 1); assert.equal((await sql("select 1 from private.team_news where user_id = $1", [x.id])).length, 0);
});

test("an admin can send work back, and the date and the numbers follow", async () => {
  const t = word(), w = await raise(p.admin.c, { p_title: t, p_assignee: p.dev2.id }), open = async who => (await fine(who.c, "team_badges")).board, sent = async () => { await fine(p.dev2.c, "close_work", close(p.dev2, w, [await proof(p.dev2, w)])); }, before = await open(p.dev2);
  await refused(p.admin.c, "decide_work", { p_work: w, p_yes: true }, /not waiting/); await sent(); assert.equal(await open(p.dev2), before - 1, "it waits for the admin now"); assert.ok((await fine(p.admin.c, "team_badges")).approvals >= 1); assert.equal((await fine(p.dev.c, "team_badges")).approvals, 0);
  for (const who of [p.admin, p.owner]) assert.equal((await news(who.c, `asks for your approval: ${t}`)).length, 1); assert.equal((await news(p.dev.c, `asks for your approval: ${t}`)).length, 0); await refused(p.dev2.c, "close_work", close(p.dev2, w, [randomUUID()]), /already waiting/);
  await refused(p.admin.c, "decide_work", { p_work: w, p_yes: false, p_text: " " }, /still missing/); await refused(p.admin.c, "decide_work", { p_work: w, p_yes: null }, /Choose/); await fine(p.admin.c, "decide_work", { p_work: w, p_yes: false, p_text: "The phone view is missing" });
  let x = await page(w); assert.deepEqual([x.state, x.sent_at, x.notes.at(-1).kind, x.notes.at(-1).body], ["doing", null, "returned", "The phone view is missing"]); assert.equal((await news(p.dev2.c, `sent DEV-${w} back`)).length, 1);
  await sent(); await fine(p.dev2.c, "move_work", { p_work: w, p_from: "check", p_to: "doing" }); assert.equal((await page(w)).sent_at, null, "taken back"); await sent();
  const both = await Promise.all([p.admin, p.owner].map(y => y.c.rpc("decide_work", { p_work: w, p_yes: true }))); assert.equal(both.filter(r => !r.error).length, 1, "one yes is enough"); x = await page(w); assert.equal(x.closed_by.name, "Dev two"); assert.ok(["Admin", "Owner"].includes(x.approved_by.name));
  const own = await raise(p.admin.c); await fine(p.admin.c, "close_work", close(p.admin, own, [await proof(p.admin, own)])); const z = await page(own); assert.equal(z.state, "done"); assert.equal(z.approved_by.name, "Admin");
});

test("a project is done only when an admin agrees", async () => {
  const id = await add(), ask = who => who.c.rpc("ask_project", { p_project: id }); await refused(p.dev.c, "ask_project", { p_project: id }, /must be live/); await fine(p.dev.c, "move_project", { p_project: id, p_from: "building", p_to: "live" }); await refused(p.dev.c, "ask_project", { p_project: id }, /GitHub link/);
  await fine(p.dev.c, "link_project", { p_project: id, p_repo: "github.com/a/b", p_live: "" }); const both = await Promise.all([p.dev, p.dev2].map(ask)); assert.equal(both.filter(r => !r.error).length, 1, "asked once"); const who = both[0].error ? p.dev2 : p.dev, x = await project(id); assert.equal(x.asked_by.name, who.name); assert.equal(x.status, "live");
  await refused(p.dev.c, "decide_project", { p_project: id, p_yes: true }, /Only an admin/); await refused(p.admin.c, "decide_project", { p_project: id, p_yes: false, p_text: "" }, /still missing/); await fine(p.admin.c, "decide_project", { p_project: id, p_yes: false, p_text: "No price page" });
  assert.equal((await project(id)).asked_at, null); assert.ok((await fine(who.c, "read_chat", { p_room: `p${id}` })).some(m => m.body.includes("No price page"))); assert.equal((await news(who.c, "did not approve")).filter(n => n.href === `/chat/p${id}`).length, 1);
  await fine(p.dev.c, "ask_project", { p_project: id }); const w = await raise(p.dev.c, { p_project: id }); await refused(p.owner.c, "decide_project", { p_project: id, p_yes: true }, /open tickets/); await finish(p.dev, w); await fine(p.owner.c, "decide_project", { p_project: id, p_yes: true }); const y = await project(id); assert.equal(y.status, "completed"); assert.equal(y.asked_at, null); assert.ok(y.completed_at);
  const other = await add(); await fine(p.dev.c, "move_project", { p_project: other, p_from: "building", p_to: "live" }); await fine(p.dev.c, "link_project", { p_project: other, p_repo: "github.com/a/b", p_live: "" }); await fine(p.dev.c, "ask_project", { p_project: other }); await fine(p.dev.c, "move_project", { p_project: other, p_from: "live", p_to: "testing" }); assert.equal((await project(other)).asked_at, null, "moving it takes the question back");
});

test("admins make groups of developers and give them projects", async () => {
  const name = word(), id = await add(), of = async who => (await fine(p.admin.c, "team_people")).find(x => x.id === who.id), has = async who => (await of(who)).projects.some(x => x.id === id), one = async () => (await fine(p.dev.c, "team_groups")).find(g => g.name === name), fresh = await newDev("Not Ready");
  await refused(p.dev.c, "save_group", { p_name: name, p_people: [p.dev.id] }, /Only an admin/); for (const [a, like] of [[{ p_name: " " }, /name of the group/], [{ p_people: [] }, /at least one/], [{ p_people: null }, /at least one/], [{ p_people: [p.a.id] }, /from the team/], [{ p_people: [p.admin.id] }, /core developers only/], [{ p_people: [fresh.id] }, /not completed/], [{ p_group: 999999999 }, /not found/]]) await refused(p.admin.c, "save_group", { p_name: name, p_people: [p.dev.id], ...a }, like);
  const g = await fine(p.admin.c, "save_group", { p_name: name, p_people: [p.dev.id, p.dev.id] }); await refused(p.owner.c, "save_group", { p_name: name.toUpperCase(), p_people: [p.dev.id] }, /already has this name/); assert.equal(await has(p.dev), false); await refused(p.dev.c, "give_project", { p_project: id, p_group: g }, /Only an admin/); await refused(p.admin.c, "give_project", { p_project: id, p_group: 999999999 }, /not found/);
  await fine(p.admin.c, "give_project", { p_project: id, p_group: g }); assert.equal(await has(p.dev), true); assert.equal(await has(p.dev2), false); assert.equal((await project(id)).group.name, name); assert.equal((await news(p.dev.c, `Your group ${name}`)).length, 1); assert.equal((await news(p.dev2.c, `Your group ${name}`)).length, 0);
  await fine(p.owner.c, "save_group", { p_name: name, p_people: [p.dev2.id], p_group: g }); assert.equal(await has(p.dev), false); assert.equal(await has(p.dev2), true); assert.equal((await news(p.dev2.c, `in the group ${name}`)).length, 1); assert.deepEqual((await one()).people.map(x => x.name), ["Dev two"]); assert.deepEqual((await one()).projects.map(x => x.id), [id]);
  await refused(p.dev.c, "delete_group", { p_group: g }, /Only an admin/); await fine(p.admin.c, "delete_group", { p_group: g }); assert.equal((await project(id)).group, null); assert.equal(await has(p.dev2), false); await fine(p.admin.c, "move_project", { p_project: id, p_from: "building", p_to: "stopped" });
});

test("everyone has one company card with an ID that never changes, and can choose a picture", async () => {
  const name = word(), up = name.toUpperCase().slice(0, 20), [x, y] = await Promise.all([1, 2].map(async () => { const q = await person(`${name} Shah`); return { ...q, c: await signIn(q, "password") }; }));
  const got = await Promise.all([x, x, y].map(q => fine(q.c, "my_card"))); assert.equal(got[0].company_id, got[1].company_id, "two pages at once, one ID"); assert.deepEqual([got[0].company_id, got[2].company_id].sort(), [`EZY-${up}-01`, `EZY-${up}-02`]);
  assert.equal(got[0].email, x.email); assert.equal(got[0].name, `${name} Shah`); assert.ok(Date.now() - new Date(got[0].joined) < 6e5); assert.ok(got[0].avatar >= 1 && got[0].avatar <= 6);
  for (const n of [0, 13, null]) await refused(x.c, "set_avatar", { p_avatar: n }, /Choose one/); await fine(x.c, "set_avatar", { p_avatar: 11 }); assert.equal((await fine(x.c, "my_card")).avatar, 11); assert.equal((await fine(y.c, "my_card")).avatar, got[2].avatar);
  await refused(newClient(), "my_card"); await refused(newClient(), "set_avatar", { p_avatar: 1 });
  const d = await newDev(name); assert.equal((await fine(d.c, "my_card")).company_id, null, "a developer gets it with the profile"); const id = await fine(d.c, "save_staff", staff({ p_name: name })); assert.equal(id, `EZY-${up}-03`); const card = await fine(d.c, "my_card"); assert.deepEqual([card.company_id, card.email], [id, "imran@shop.example"]);
  await fine(p.admin.c, "set_avatar", { p_avatar: 9 }); const all = await fine(p.dev.c, "team_avatars"); assert.equal(all[p.admin.id], 9); assert.equal(all[x.id], undefined, "only the team");
});
