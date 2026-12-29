// Makes one login each for Admin, Super admin and Core developer on this computer: npm run team-logins
// Running it again gives new passwords to all three. They skip the phone code, which every other team account still needs. The details go into local-logins.txt, which git ignores.
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

let env;
try { const text = execSync("npx supabase status -o json", { cwd: new URL("..", import.meta.url), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); env = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); }
catch { console.log("The backend is not running. Run: npm start"); process.exit(1); }
for (const url of [env.API_URL, env.DB_URL]) if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw new Error("This works only on your own computer.");

const TEAM = [["Admin", "admin", "admin"], ["Super admin", "super_admin", "owner"], ["Core developer", "developer", "dev"]];
const auth = createClient(env.API_URL, env.SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } }).auth.admin;
const db = new pg.Client({ connectionString: env.DB_URL }), lines = ["Logins for this computer only. They do not work on the live site.", ""];
await db.connect();
try {
  for (const [name, role, host] of TEAM) {
    const email = `${host}@ezydhandha.test`, password = `Local-${randomBytes(9).toString("hex")}`, { rows: [old] } = await db.query("select id from auth.users where email = $1", [email]);
    const { data, error } = old ? await auth.updateUserById(old.id, { password }) : await auth.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Local ${name}` } });
    if (error) throw error;
    await db.query("insert into public.user_roles (user_id, role) values ($1, $2) on conflict do nothing", [data.user.id, role]);
    await db.query("delete from auth.mfa_factors where user_id = $1", [data.user.id]);
    await db.query("insert into private.no_code_people (user_id) values ($1) on conflict do nothing", [data.user.id]);
    lines.push(name, `  Address:  http://${host}.localhost:3000/${{ admin: "admin", owner: "super-admin", dev: "developer" }[host]}-login`, `  Email:    ${email}`, `  Password: ${password}`, "");
  }
  lines.push("These three do not ask for a phone code.", "To get new passwords, run npm run team-logins in the backend folder.", "");
  writeFileSync(new URL("../local-logins.txt", import.meta.url), lines.join("\n"));
  console.log("Done. The logins are in backend/local-logins.txt");
} finally { await db.end(); }
