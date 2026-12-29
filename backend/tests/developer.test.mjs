import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db, sql, team, newClient } from "./helpers.mjs";

const p = {}, KEY = "only-for-this-computer";
const fine = async (c, f, a) => { const { data, error } = await c.rpc(f, a); assert.equal(error, null, `${f}: ${error?.message}`); return data; };
const refused = async (c, f, a, like) => { const { error } = await c.rpc(f, a); assert.ok(error, `${f} should be refused`); if (like) assert.match(error.message, like); return error; };
const word = () => "err" + randomUUID().replace(/[^a-f]/g, "") + "x".repeat(3), tell = (message, more = {}) => fine(newClient(), "report_error", { p_key: KEY, p_source: "page", p_page: "/account", p_message: message, ...more });
const mine = async w => (await fine(p.dev.c, "list_errors")).filter(e => e.message.includes(w));

before(async () => { p.dev = await team("Dev", "developer"); });
after(() => db.end());

test("a core developer sees no clients, orders, money or team lists", async () => {
  for (const f of ["team_orders", "team_clients", "team_tickets", "team_refunds", "team_builders", "team_agents", "team_payouts", "list_team", "list_invites", "list_blocked", "read_settings", "business_numbers", "list_appeals"]) assert.equal((await refused(p.dev.c, f)).code, "42501", f);
  assert.equal((await refused(p.dev.c, "find_people", { p_text: "asha" })).code, "42501");
  assert.equal((await refused(p.dev.c, "create_invite", { p_email: "x@example.test", p_role: "admin" })).code, "42501");
});

test("errors are saved only with the key", async () => {
  const w = word(), base = { p_source: "page", p_page: "/x", p_message: w };
  for (const key of ["", "wrong", null]) assert.equal(await fine(newClient(), "report_error", { p_key: key, ...base }), false);
  assert.equal(await tell(w, { p_source: "other" }), false); assert.equal((await mine(w)).length, 0);
  for (const f of ["scrub", "set_report_key", "key_fits"]) assert.ok((await p.dev.c.schema("private").rpc(f, { p: "x" })).error);
});

test("the same error is one line with a count, and opens again after a fix", async () => {
  const w = word(); for (let i = 0; i < 3; i++) await tell(w, { p_page: `/orders/${i + 10}`, p_release: "one" });
  let [e, ...rest] = await mine(w); assert.equal(rest.length, 0); assert.equal(e.count, 3); assert.equal(e.page, "/orders/[id]"); assert.equal(e.days.length, 14); assert.equal(e.days[13], 3); assert.equal(e.days[12], 0); assert.equal(e.first_release, "one");
  await sql("update private.errors set fixed_at = now(), fixed_by = $2 where id = $1", [e.id, p.dev.id]);
  [e] = await mine(w); assert.equal(e.fixed_by, "Dev"); assert.equal(e.came_back, false);
  await tell(w, { p_page: "/orders/99", p_release: "two" }); [e] = await mine(w); assert.equal(e.fixed_at, null); assert.equal(e.came_back, true); assert.equal(e.count, 4); assert.equal(e.first_release, "one"); assert.equal(e.last_release, "two");
});

test("details about people are taken out before an error is saved", async () => {
  const w = word(), secrets = ["asha.k@shop.example", "98765 43210", "+91-98765-43210", "000111222333", "ABCDE1234F", "0b2f6a0e-8a44-4d3f-9a55-0a1b2c3d4e5f", "a1B2c3D4e5F6g7H8i9J0k1L2", "Meera Shah", "Asha"];
  await tell(`${w} Key (email)=(${secrets[0]}) call ${secrets[1]} or ${secrets[2]} account ${secrets[3]} tax ${secrets[4]} id ${secrets[5]} link ${secrets[6]} name '${secrets[7]}' by "${secrets[8]}" reading 'price'`, { p_page: `/invite/${secrets[6]}?email=${secrets[0]}` });
  const [e] = await mine(w); for (const s of secrets) assert.ok(!(e.message + e.page).includes(s), `${s} is still in: ${e.message} ${e.page}`);
  assert.match(e.message, /reading 'price'/); assert.equal(e.page, "/invite/[code]");
});

test("a flood of different errors stops at a thousand, and old ones go away", async () => {
  const c = await db.connect(), w = word(), say = m => c.query("select public.report_error($1, 'page', '/x', $2) r", [KEY, m]).then(r => r.rows[0].r);
  try {
    await c.query("begin"); assert.equal(await say(w), true);
    await c.query("insert into private.errors (source, page, message) select 'page', '/flood', 'f' || n from generate_series(1, 1000) n");
    assert.equal(await say(w + " new"), false); assert.equal(await say(w), true);
    await c.query("update private.errors set last_at = now() - interval '91 days' where page = '/flood'"); assert.equal(await say(w + " new"), true);
    assert.equal((await c.query("select count(*)::int n from private.errors where page = '/flood'")).rows[0].n, 0);
  } finally { await c.query("rollback"); c.release(); }
});
