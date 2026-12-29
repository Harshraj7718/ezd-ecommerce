// Shared by the tests. They run only against the copy on this computer, never a real project.
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

const text = execSync("npx supabase status -o json", { cwd: new URL("..", import.meta.url), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
export const env = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
if (!["127.0.0.1", "localhost"].includes(new URL(env.API_URL).hostname)) throw new Error("Tests must run on the local copy.");

export const db = new pg.Pool({ connectionString: env.DB_URL, max: 4 });
export const sql = (q, v) => db.query(q, v).then(r => r.rows);
// Rules changed on the Settings page would fail tests that have nothing wrong with them, so say it plainly.
const changed = await sql("select key from private.settings where (key, value) not in (('refund_limit', 5000), ('commission', 15), ('payout_days', 7), ('orders_open', 1), ('builders_open', 1))");
if (changed.length) { await db.end(); throw new Error(`Settings were changed on this computer (${changed.map(c => c.key).join(", ")}). Put them back on the super admin Settings page, or run "npm run reset" in backend.`); }
const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const newClient = () => createClient(env.API_URL, env.PUBLISHABLE_KEY, options);
export const service = createClient(env.API_URL, env.SECRET_KEY, options);
const ok = ({ data, error }) => { if (error) throw error; return data; };

// A confirmed account. roles go straight into the table: the invite path has its own tests.
export async function person(name, roles = []) {
  const email = `${name.replace(/\W/g, "").toLowerCase()}-${randomUUID().slice(0, 8)}@example.test`, password = `Test-${randomUUID()}`;
  const { user } = ok(await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } }));
  for (const role of roles) await sql("insert into public.user_roles (user_id, role) values ($1, $2)", [user.id, role]);
  return { id: user.id, email, password, name };
}

// A session opened with an emailed code. The admin key reads the code here, so no email has to arrive.
export async function codeSession(p) {
  const c = newClient(), { properties } = ok(await service.auth.admin.generateLink({ type: "magiclink", email: p.email }));
  ok(await c.auth.verifyOtp({ email: p.email, token: properties.email_otp, type: "email" })); return c;
}
// step "password" stops before the email code, like someone who only stole the password.
export async function signIn(p, step = "code") {
  const c = newClient();
  ok(await c.auth.signInWithPassword({ email: p.email, password: p.password }));
  if (step === "password") return c;
  const ticket = ok(await c.rpc("start_email_check")), once = await codeSession(p);
  ok(await once.rpc("finish_email_check", { p_ticket: ticket })); await once.auth.signOut({ scope: "local" });
  return c;
}
export async function team(name, role) {
  const p = await person(name, [role]);
  // A core developer needs a finished profile before anything opens. Filling it in has its own tests.
  if (role === "developer") await sql("insert into private.staff (user_id, employee_id, email, country, bank_name, bank_account, bank_code) values ($1, $2, $3, 'IN', $4, '123456789012', 'HDFC0001234')", [p.id, `EZY-TEST-${randomUUID().slice(0, 8)}`, p.email, name]);
  const c = await signIn(p);
  const { data } = await c.rpc("touch_team_session");
  if (data !== "ok") throw new Error(`${name}: ${data}`);
  return { ...p, c };
}
export const sessionId = async c => JSON.parse(Buffer.from((await c.auth.getSession()).data.session.access_token.split(".")[1], "base64url")).session_id;
