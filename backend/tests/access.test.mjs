import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { db, sql, person, signIn, team, newClient, sessionId, codeSession, service, env } from "./helpers.mjs";

const p = {};
before(async () => {
  const add = async (k, f) => { p[k] = await f; };
  await Promise.all([
    add("client", person("Client").then(async x => ({ ...x, c: await signIn(x, "password") }))),
    add("other", person("Other").then(async x => ({ ...x, c: await signIn(x, "password") }))),
    add("builder", person("Builder", ["builder"]).then(async x => ({ ...x, c: await signIn(x, "password") }))),
    add("admin", team("Admin", "admin")), add("owner", team("Owner", "super_admin")),
    add("owner2", team("Owner two", "super_admin")), add("dev", team("Dev", "developer"))
  ]);
});
after(() => db.end());
const call = (c, f, a) => c.rpc(f, a);
const refused = async (c, f, a, why) => { const { error } = await call(c, f, a); assert.ok(error, `${why ?? f} should be refused`); return error.message; };
const fine = async (c, f, a) => { const { data, error } = await call(c, f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };

test("only super admins can use the team functions", async () => {
  const jobs = [["list_team"], ["list_invites"], ["create_invite", { p_email: "x@example.test", p_role: "admin" }], ["cancel_invite", { p_id: p.client.id }],
    ["sign_out_person", { p_user: p.other.id }], ["create_login", { p_name: "X", p_email: "x@example.test", p_role: "admin", p_password: "Test-12345678" }], ["set_team_password", { p_user: p.dev.id, p_password: "Test-12345678" }], ["remove_role", { p_user: p.admin.id, p_role: "admin" }]];
  const visitor = { c: newClient() };
  await Promise.all([visitor, p.client, p.builder, p.admin, p.dev].flatMap(who => jobs.map(([f, a]) => refused(who.c, f, a, `${who.name ?? "Visitor"} ${f}`))));
  assert.ok((await fine(p.owner.c, "list_team")).length >= 5);
});

test("the status page opens for the team only", async () => {
  for (const who of [p.admin, p.owner, p.dev]) assert.ok((await fine(who.c, "system_status")).last_change);
  for (const who of [p.client, p.builder]) await refused(who.c, "system_status");
  await refused(newClient(), "system_status");
});

test("nobody can read or change a table directly", async () => {
  const tables = ["profiles", "user_roles", "team_invites", "activity_log", "notifications"];
  for (const who of [{ c: newClient() }, p.client, p.builder, p.admin, p.owner, p.dev]) await Promise.all(tables.flatMap(t => [
    who.c.from(t).select("*").then(r => assert.equal(r.error?.code, "42501", `read ${t}`)),
    who.c.from(t).delete().not({ user_roles: "granted_at", activity_log: "at", notifications: "at" }[t] ?? "created_at", "is", null).then(r => assert.equal(r.error?.code, "42501", `delete ${t}`))]));
  const { error } = await p.client.c.from("user_roles").insert({ user_id: p.client.id, role: "super_admin" });
  assert.ok(error);
  assert.deepEqual((await fine(p.client.c, "my_access")).roles, []);
});

test("private functions cannot be called from outside", async () => {
  for (const f of ["make_first_super_admin", "open_first_super_admin", "log", "has_role"]) {
    assert.ok((await p.client.c.schema("private").rpc(f, {})).error);
    assert.ok((await p.client.c.rpc(f, {})).error);
  }
  const open = await sql(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public','private') and has_function_privilege('anon', p.oid, 'execute')`);
  assert.deepEqual(open.map(r => r.proname).sort(), ["contact_details", "count_visit", "finish_pay_link", "keep_pay_link", "order_pay_links", "read_invite", "read_member_invite", "report_error", "website_agents"]);
});

test("writing a role into your own sign-up details gives nothing", async () => {
  await p.other.c.auth.updateUser({ data: { role: "super_admin", roles: ["super_admin"], app_role: "super_admin" } });
  await p.other.c.auth.refreshSession();
  await refused(p.other.c, "list_team");
});

test("a stolen team password is not enough", async () => {
  for (const [who, f] of [[p.owner, "list_team"], [p.admin, "system_status"], [p.dev, "system_status"]]) {
    const c = await signIn(who, "password");
    assert.equal(await fine(c, "touch_team_session"), "needs_code");
    await refused(c, f, undefined, "password only");
    // and it cannot add a phone app of its own to get past the email
    assert.equal((await c.auth.mfa.enroll({ factorType: "totp", friendlyName: "Thief" })).data, null);
  }
});

test("the email code opens only the sign-in that asked for it", async () => {
  const x = await person("Codes", ["admin"]), y = await person("Codes two", ["admin"]), a = await signIn(x, "password"), b = await signIn(x, "password"), other = await signIn(y, "password");
  const early = await codeSession(x), ticket = await fine(a, "start_email_check");
  await refused(early, "finish_email_check", { p_ticket: ticket }, "a code used before the ticket"); await refused(a, "finish_email_check", { p_ticket: ticket }, "the password session itself");
  await refused(early, "start_email_check", undefined, "the inbox alone"); await refused(early, "team_clients"); assert.equal(await fine(early, "touch_team_session"), "needs_code");
  await refused(await codeSession(y), "finish_email_check", { p_ticket: ticket }, "someone else's code"); assert.equal(await fine(a, "touch_team_session"), "needs_code");
  const once = await codeSession(x); for (const p_ticket of ["", "nonsense", null]) await refused(once, "finish_email_check", { p_ticket });
  await fine(once, "finish_email_check", { p_ticket: ticket }); await refused(once, "finish_email_check", { p_ticket: ticket }, "twice");
  assert.equal(await fine(a, "touch_team_session"), "ok"); await fine(a, "team_clients"); for (const c of [b, other, once]) assert.equal(await fine(c, "touch_team_session"), "needs_code");
  const late = await fine(b, "start_email_check"); await sql("update private.email_tickets set made_at = now() - interval '61 minutes' where user_id = $1", [x.id]); await refused(await codeSession(x), "finish_email_check", { p_ticket: late }, "too late");
  const first = await fine(b, "start_email_check"), second = await fine(b, "start_email_check"), last = await codeSession(x); await refused(last, "finish_email_check", { p_ticket: first }, "replaced"); await fine(last, "finish_email_check", { p_ticket: second });
  for (const f of ["start_email_check", "finish_email_check"]) await refused(newClient(), f, f[0] === "f" ? { p_ticket: ticket } : undefined, "signed out");
});

test("only a listed test login may skip the email code, and it gets nothing more than its own role", async () => {
  const listed = await person("Listed", ["admin"]), other = await person("Other", ["admin"]), c = await signIn(listed, "password"), d = await signIn(other, "password");
  assert.equal(await fine(c, "touch_team_session"), "needs_code"); await sql("insert into private.no_code_people (user_id) values ($1)", [listed.id]);
  assert.equal(await fine(c, "touch_team_session"), "ok"); assert.equal(await fine(d, "touch_team_session"), "needs_code");
  assert.equal((await fine(c, "my_access")).code_passed, true); assert.equal((await fine(d, "my_access")).code_passed, false);
  await fine(c, "team_clients"); await refused(d, "team_clients"); await refused(c, "find_people", { p_text: "Listed" });
  await sql("delete from private.no_code_people where user_id = $1", [listed.id]); await refused(c, "team_clients");
});
test("a team session ends after 30 minutes without use, and stays ended", async () => {
  const x = await team("Idle", "admin"), id = await sessionId(x.c);
  await sql("update private.team_sessions set last_seen = now() - interval '29 minutes' where session_id = $1", [id]);
  assert.equal(await fine(x.c, "touch_team_session"), "ok");
  await sql("update private.team_sessions set last_seen = now() - interval '31 minutes' where session_id = $1", [id]);
  await refused(x.c, "system_status", undefined, "idle session");
  assert.equal(await fine(x.c, "touch_team_session"), "timed_out");
  assert.equal(await fine(x.c, "touch_team_session"), "timed_out");
  assert.ok((await x.c.auth.refreshSession()).error);
});

test("a session left idle for days stays closed when the old ones are cleared", async () => {
  const x = await team("Away", "admin");
  await sql("update private.team_sessions set last_seen = now() - interval '2 days' where session_id = $1", [await sessionId(x.c)]);
  await team("Next in", "developer");
  assert.equal(await fine(x.c, "touch_team_session"), "timed_out");
  await refused(x.c, "system_status");
});

test("a super admin who is removed or blocked leaves no working invites", async () => {
  for (const [f, more] of [["remove_role", { p_role: "super_admin" }], ["block_person", { p_reason: "Test" }]]) {
    const [bad, friend] = await Promise.all([team("Bad", "super_admin"), person("Friend")]), token = await fine(bad.c, "create_invite", { p_email: friend.email, p_role: "super_admin" });
    await fine(p.owner.c, f, { p_user: bad.id, ...more });
    await refused(await signIn(friend, "password"), "accept_invite", { p_token: token }, f);
  }
});

test("signing a person out works at once on every device", async () => {
  const x = await person("Busy"), a = await signIn(x, "password"), b = await signIn(x, "password");
  assert.ok(await fine(a, "my_access"));
  await fine(p.owner.c, "sign_out_person", { p_user: x.id });
  assert.equal(await fine(a, "my_access"), null); assert.equal(await fine(b, "my_access"), null);
  await refused(a, "read_activity");
});

test("removing a role works at once, and never on yourself", async () => {
  const x = await team("Leaver", "admin");
  await fine(x.c, "system_status");
  await fine(p.owner.c, "remove_role", { p_user: x.id, p_role: "admin" });
  await refused(x.c, "system_status");
  assert.match(await refused(p.owner.c, "remove_role", { p_user: p.owner.id, p_role: "super_admin" }), /your own role/);
});

test("two super admins cannot remove each other at the same moment", async () => {
  const [a, b] = await Promise.all([team("Left", "super_admin"), team("Right", "super_admin")]);
  const r = await Promise.all([call(a.c, "remove_role", { p_user: b.id, p_role: "super_admin" }), call(b.c, "remove_role", { p_user: a.id, p_role: "super_admin" })]);
  assert.equal(r.filter(x => !x.error).length, 1);
});

test("an invite works once, for the right person only", async () => {
  const x = await person("New admin"), c = await signIn(x, "password");
  const token = await fine(p.owner.c, "create_invite", { p_email: ` ${x.email.toUpperCase()} `, p_role: "admin" });
  assert.deepEqual(await fine(newClient(), "read_invite", { p_token: token }), [{ email: x.email, role: "admin" }]);
  assert.match(await refused(p.client.c, "accept_invite", { p_token: token }), /different email/);
  await refused(newClient(), "accept_invite", { p_token: token });
  const both = await Promise.all([call(c, "accept_invite", { p_token: token }), call(c, "accept_invite", { p_token: token })]);
  assert.equal(both.filter(r => !r.error).length, 1);
  assert.deepEqual((await fine(c, "my_access")).roles, ["admin"]);
  assert.equal(await fine(c, "touch_team_session"), "needs_code");
  assert.deepEqual(await fine(newClient(), "read_invite", { p_token: token }), []);
  const [row] = await sql("select row_to_json(i)::text t from public.team_invites i where email = $1", [x.email]);
  assert.ok(!row.t.includes(token), "the link must not be stored");
});

test("old, replaced, cancelled and made-up invites are refused", async () => {
  const x = await person("Late"), c = await signIn(x, "password"), invite = () => fine(p.owner.c, "create_invite", { p_email: x.email, p_role: "developer" });
  const first = await invite(), second = await invite();
  await refused(c, "accept_invite", { p_token: first }, "replaced");
  await sql("update public.team_invites set expires_at = now() - interval '1 second' where email = $1", [x.email]);
  await refused(c, "accept_invite", { p_token: second }, "expired");
  const third = await invite(), [open] = (await fine(p.owner.c, "list_invites")).filter(i => i.email === x.email);
  await fine(p.owner.c, "cancel_invite", { p_id: open.id });
  await refused(c, "accept_invite", { p_token: third }, "cancelled");
  for (const bad of ["", null, "abc"]) await refused(c, "accept_invite", { p_token: bad }, "made up");
  assert.match(await refused(p.owner.c, "create_invite", { p_email: p.owner.email, p_role: "admin" }), /yourself/);
  assert.match(await refused(p.owner.c, "create_invite", { p_email: p.admin.email, p_role: "admin" }), /already/);
  await refused(p.owner.c, "create_invite", { p_email: "not an email", p_role: "admin" });
});

test("an unconfirmed email cannot take an invite", async () => {
  const email = `unconfirmed-${Date.now()}@example.test`, c = newClient();
  const token = await fine(p.owner.c, "create_invite", { p_email: email, p_role: "admin" });
  await c.auth.signUp({ email, password: "Test-password-1" }); await c.auth.signInWithPassword({ email, password: "Test-password-1" });
  // The email check is off on this computer, so take the confirmation away to test the rule in the database.
  await sql("update auth.users set email_confirmed_at = null where email = $1", [email]);
  assert.match(await refused(c, "accept_invite", { p_token: token }), /different email/);
});

test("each person sees only their part of the activity log", async () => {
  const read = who => fine(who.c, "read_activity", { p_limit: 200 });
  const [client, admin, dev, owner] = await Promise.all([p.client, p.admin, p.dev, p.owner].map(read));
  assert.ok(client.length && client.every(r => r.area === "account" && r.actor === "Client"));
  assert.ok(admin.some(r => r.area === "admin") && admin.every(r => r.area === "admin" || r.actor === "Admin"));
  assert.ok(dev.some(r => r.area === "technical") && dev.every(r => r.area === "technical" || r.actor === "Dev"));
  assert.deepEqual([...new Set(owner.map(r => r.area))].sort(), ["account", "admin", "owner", "technical"]);
});

test("nobody can change the activity log, not even inside the database", async () => {
  for (const q of ["update public.activity_log set action = 'x'", "delete from public.activity_log", "truncate public.activity_log"]) await assert.rejects(sql(q), /cannot be changed/);
});

test("deleting an account keeps the log and removes the name", async () => {
  const x = await person("Gone");
  await sql("delete from auth.users where id = $1", [x.id]);
  assert.equal((await sql("select 1 from public.activity_log where actor_id = $1", [x.id])).length, 1);
  assert.equal((await sql("select 1 from public.profiles where id = $1", [x.id])).length, 0);
});

test("the first super admin can be made only once", async () => {
  await assert.rejects(sql("select private.make_first_super_admin($1)", [p.client.email]), /already exists/);
  await assert.rejects(sql("select private.open_first_super_admin('nobody@example.test', '')"), /already exists/);
  const c = await db.connect();
  try {
    await c.query("begin"); await c.query("delete from public.user_roles where role = 'super_admin'");
    await assert.rejects((async () => { await c.query("savepoint s"); await c.query("select private.make_first_super_admin('nobody@example.test')"); })(), /Sign up/);
    await c.query("rollback to s"); await c.query("select private.make_first_super_admin($1)", [p.client.email]);
    assert.equal((await c.query("select user_id from public.user_roles where role = 'super_admin'")).rows[0].user_id, p.client.id);
  } finally { await c.query("rollback"); c.release(); }
});

test("a super admin opens a login with a password, and only for an admin or a core developer", async () => {
  const w = Math.random().toString(36).slice(2), a = { p_name: "New Admin", p_email: ` Made-${w}@Example.test `, p_role: "admin", p_password: "First-pass-1", p_powers: ["support"] }, email = `made-${w}@example.test`, go = more => call(p.owner.c, "create_login", { ...a, ...more });
  for (const [more, like] of [[{ p_role: "super_admin" }, /Admin or Core/], [{ p_role: "builder" }, /Admin or Core/], [{ p_password: "short1" }, /10 to 72/], [{ p_password: "onlyletters" }, /10 to 72/], [{ p_password: "a1" + "x".repeat(80) }, /10 to 72/], [{ p_email: "nope" }, /valid email/], [{ p_name: " " }, /name/], [{ p_powers: [] }, /at least one/], [{ p_email: p.client.email }, /already has an account/]]) assert.match((await go(more)).error.message, like);
  const both = await Promise.all([go(), go()]); assert.equal(both.filter(r => !r.error).length, 1, "sent twice, made once"); const id = both.find(r => !r.error).data;
  const x = { id, email, password: a.p_password }, c = await signIn(x, "password"); assert.equal(await fine(c, "touch_team_session"), "needs_code", "the password alone is not enough");
  const in2 = await signIn(x); assert.equal(await fine(in2, "touch_team_session"), "ok"); const me = await fine(in2, "my_access"); assert.deepEqual([me.name, me.roles, me.powers], ["New Admin", ["admin"], ["support"]]);
  await refused(p.owner.c, "set_team_password", { p_user: p.owner2.id, p_password: "Second-pass-2" }); await refused(p.owner.c, "set_team_password", { p_user: p.client.id, p_password: "Second-pass-2" }); await refused(p.owner.c, "set_team_password", { p_user: p.builder.id, p_password: "Second-pass-2" });
  await fine(p.owner.c, "set_team_password", { p_user: id, p_password: "Second-pass-2" }); await refused(in2, "list_team", undefined, "signed out"); assert.equal(await fine(in2, "touch_team_session"), "timed_out");
  assert.ok((await newClient().auth.signInWithPassword({ email, password: a.p_password })).error, "the old password stops"); const again = await signIn({ ...x, password: "Second-pass-2" }, "password");
  assert.equal(await fine(again, "touch_team_session"), "needs_code", "a new password alone is not enough");
  const log = JSON.stringify(await sql("select action, details from public.activity_log where subject_id = $1", [id])); assert.match(log, /login_created/); assert.match(log, /password_set/); assert.doesNotMatch(log, /pass-/);
  assert.equal((await service.auth.admin.getUserById(id)).data.user.identities.length, 1);
});
