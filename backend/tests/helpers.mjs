// Shared by the tests. They run only against the copy on this computer, never a real project.
import { execSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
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

export function totp(secret, at = Date.now()) {
  const bits = [...secret.replace(/=+$/, "")].map(c => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map(b => parseInt(b, 2)));
  const count = Buffer.alloc(8); count.writeBigUInt64BE(BigInt(Math.floor(at / 30000)));
  const h = createHmac("sha1", key).update(count).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
}

// A confirmed account. roles go straight into the table: the invite path has its own tests.
export async function person(name, roles = []) {
  const email = `${name.replace(/\W/g, "").toLowerCase()}-${randomUUID().slice(0, 8)}@example.test`, password = `Test-${randomUUID()}`;
  const { user } = ok(await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } }));
  for (const role of roles) await sql("insert into public.user_roles (user_id, role) values ($1, $2)", [user.id, role]);
  return { id: user.id, email, password, name };
}

// step "password" stops before the phone code, like someone who only stole the password.
export async function signIn(p, step = "code") {
  const c = newClient();
  ok(await c.auth.signInWithPassword({ email: p.email, password: p.password }));
  if (step === "password") return c;
  if (!p.secret) {
    const f = ok(await c.auth.mfa.enroll({ factorType: "totp", friendlyName: "Phone" }));
    p.factor = f.id; p.secret = f.totp.secret;
  }
  // The sign-in service refuses two code checks that start in the same instant, which happens only when many tests run at once.
  for (let i = 0; ; i++) { const r = await c.auth.mfa.challengeAndVerify({ factorId: p.factor, code: totp(p.secret) }); if (r.error?.status === 500 && i < 3) continue; ok(r); break; }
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
