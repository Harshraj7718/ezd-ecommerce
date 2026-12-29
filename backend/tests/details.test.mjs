// Country, gender and age: who can save and see them, and the count for super admins.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { db, newClient, person, service, signIn, sql, team } from "./helpers.mjs";

const p = {}, call = (c, f, a) => c.rpc(f, a), fine = async (c, f, a) => { const r = await call(c, f, a); assert.equal(r.error, null, f); return r.data; };
const refused = async (c, f, a, like) => { const r = await call(c, f, a); assert.ok(r.error, f); if (like) assert.match(r.error.message, like); };
const client = async n => { const x = await person(n); return { ...x, c: await signIn(x, "password") }; };
const ok = { p_country: "DE", p_gender: "woman", p_age: 31 };
before(async () => { [p.owner, p.admin, p.dev, p.x] = await Promise.all([team("Details owner", "super_admin"), team("Details admin", "admin"), team("Details dev", "developer"), client("Details person")]); });
after(() => db.end());

test("a person saves country, gender and age, and wrong answers are refused", async () => {
  assert.deepEqual(await fine(p.x.c, "my_details"), { country: null, gender: null, age: null, fixed: false });
  for (const [more, like] of [[{ p_country: "" }, /country/], [{ p_country: "Germany" }, /country/], [{ p_gender: "" }, /gender/], [{ p_gender: "robot" }, /gender/], [{ p_gender: null }, /gender/], [{ p_age: 17 }, /18 or older/], [{ p_age: 101 }, /18 or older/], [{ p_age: null }, /18 or older/]]) await refused(p.x.c, "save_details", { ...ok, ...more }, like);
  await fine(p.x.c, "save_details", ok); assert.deepEqual(await fine(p.x.c, "my_details"), { country: "DE", gender: "woman", age: 31, fixed: false });
  await fine(p.x.c, "save_details", { p_gender: "unsaid", p_age: 32 }); assert.equal((await fine(p.x.c, "my_details")).country, "DE", "leaving the country out keeps it");
});
test("the age grows by itself, also when the form is saved again", async () => {
  await fine(p.x.c, "save_details", ok); await sql("update private.person_details set age_on = age_on - 400 where user_id = $1", [p.x.id]); assert.equal((await fine(p.x.c, "my_details")).age, 32);
  await fine(p.x.c, "save_details", { ...ok, p_age: 32 }); assert.equal((await sql("select age from private.person_details where user_id = $1", [p.x.id]))[0].age, 31);
});
test("only super admins see the count and other people's details", async () => {
  for (const c of [p.x.c, p.admin.c, p.dev.c, newClient()]) await refused(c, "people_by_country");
  await refused(newClient(), "my_details"); await refused(newClient(), "save_details", ok);
  const [found] = await fine(p.owner.c, "find_people", { p_text: p.x.email }); assert.equal(found.details.country, "DE"); await refused(p.admin.c, "find_people", { p_text: p.x.email });
  assert.ok((await p.x.c.schema("private").from("person_details").select()).error);
});
test("people are counted once, by role and country", async () => {
  const at = async c => (await fine(p.owner.c, "people_by_country")).find(r => r.country === c) ?? { people: 0, buyers: 0, sellers: 0, developers: 0 }, land = "ZM";
  const [x, d] = await Promise.all([client("Counted"), team("Counted dev", "developer")]), was = await at(land);
  await fine(x.c, "save_details", { ...ok, p_country: land }); assert.deepEqual(await at(land), was, "an account without a profile is not counted");
  await fine(x.c, "save_business", { p_name: "Counted shop", p_social: "", p_website: "" }); await sql("insert into public.user_roles (user_id, role) values ($1, 'builder')", [x.id]);
  await sql("update private.staff set country = $2 where user_id = $1", [d.id, land]);
  let now = await at(land); assert.deepEqual([now.people, now.buyers, now.sellers, now.developers].map((n, i) => n - [was.people, was.buyers, was.sellers, was.developers][i]), [2, 1, 1, 1]);
  await fine(p.owner.c, "block_person", { p_user: x.id, p_reason: "Test" }); now = await at(land); assert.equal(now.people - was.people, 1, "blocked accounts are left out");
});
test("the country given with bank details counts, and cannot be changed next to them", async () => {
  await fine(p.dev.c, "save_details", ok); const me = await fine(p.dev.c, "my_details"); assert.equal(me.country, "IN"); assert.equal(me.fixed, true); assert.equal(me.gender, "woman");
});
test("sign-up answers move to private storage, and wrong ones never stop an account", async () => {
  const go = async about => { const c = newClient(), email = `new-${crypto.randomUUID()}@example.test`, r = await c.auth.signUp({ email, password: "Test-12345678", options: { data: { full_name: "About", about } } }); assert.equal(r.error, null); return r.data.user.id; };
  const a = await go({ country: "FR", gender: "man", age: "44" }), [row] = await sql("select country, gender, age from private.person_details where user_id = $1", [a]); assert.deepEqual(row, { country: "FR", gender: "man", age: 44 });
  const kept = JSON.stringify(await sql("select u.raw_user_meta_data, i.identity_data from auth.users u join auth.identities i on i.user_id = u.id where u.id = $1", [a])); assert.doesNotMatch(kept, /"about"|gender/); assert.match(kept, /full_name/);
  for (const bad of [{ country: "xx1", gender: "?", age: "9" }, { age: "999999999999" }, "text", [1], null, 5]) await go(bad);
  assert.equal((await service.auth.admin.getUserById(a)).data.user.user_metadata.about, undefined);
});
