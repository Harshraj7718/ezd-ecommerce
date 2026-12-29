// Sets up the live Supabase project. The settings come from .env.live (see live-settings.example).
//   npm run live -- check   only looks: what is in the online database now
//   npm run live -- setup   tables and rules, Brevo email, sign-in settings, keys. Stops if the database holds anything it did not make.
//   npm run live -- admin   opens the account of the first super admin
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const file = new URL("../.env.live", import.meta.url), here = new URL("..", import.meta.url), step = process.argv[2];
const stop = text => { console.log(text); process.exit(1); };
let text; try { text = readFileSync(file, "utf8"); } catch { stop("Copy live-settings.example to .env.live and fill it in first."); }
const env = Object.fromEntries(text.split(/\r?\n/).map(l => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map(m => [m[1], m[2].trim().replace(/^(["'])(.*)\1$/, "$2")]));
const need = (...names) => { const empty = names.filter(n => !env[n]); if (empty.length) stop(`Still empty in backend/.env.live: ${empty.join(", ")}`); };
const quote = s => `'${String(s).replaceAll("'", "''")}'`;

async function api(path, method = "GET", body) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${env.PROJECT_REF}${path}`, { method, headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  if (r.status === 401) stop("Supabase did not accept the access token. Make a new one and put it in backend/.env.live.");
  if (r.status === 403 || r.status === 404) stop("This access token cannot open the project. Make it with the Supabase account that owns the project.");
  if (!r.ok) stop(`Supabase answered ${r.status} to ${method} ${path || "the project"}: ${(await r.text()).slice(0, 400)}`);
  return r.status === 204 ? null : r.json();
}
const sql = (query, read_only = false) => api("/database/query", "POST", { query, read_only });

async function look() {
  const project = await api("");
  const tables = (await sql("select n.nspname || '.' || c.relname as name, n.nspname as schema, (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from %I.%I', n.nspname, c.relname), false, true, '')))[1]::text::int as rows from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p') and (n.nspname in ('public', 'private') or (n.nspname, c.relname) in (('auth', 'users'), ('storage', 'buckets'), ('storage', 'objects'))) order by 1", true));
  const [{ ours }] = await sql("select to_regprocedure('private.make_first_super_admin(text)') is not null as ours", true);
  const [{ skip }] = ours ? await sql("select count(*)::int as skip from private.no_code_people", true) : [{ skip: 0 }];
  return { project, tables, ours, skip };
}
const show = ({ project, tables, ours }) => {
  console.log(`Project: ${project.name} (${env.PROJECT_REF}), ${project.region}, ${project.status}`);
  console.log(ours ? "The EzyDhandha tables are there." : "The EzyDhandha tables are not there yet.");
  const full = tables.filter(t => t.rows); console.log(full.length ? full.map(t => `  ${t.name}: ${t.rows}`).join("\n") : "No accounts and no data.");
};

need("SUPABASE_ACCESS_TOKEN", "PROJECT_REF");
if (!/^[a-z]{20}$/.test(env.PROJECT_REF)) stop("PROJECT_REF is the 20 letters in front of .supabase.co");

if (step === "check") show(await look());

else if (step === "setup") {
  need("BREVO_SMTP_LOGIN", "BREVO_SMTP_KEY", "SENDER_EMAIL", "SITE_HOST", "ADMIN_HOST", "OWNER_HOST", "DEV_HOST");
  if (env.BREVO_SMTP_KEY.startsWith("xkeysib-")) stop("BREVO_SMTP_KEY is an API key. Brevo needs an SMTP key here. It starts with xsmtpsib-.");
  const before = await look(); show(before);
  if (!before.ours && before.tables.some(t => t.rows || t.schema !== "auth" && t.schema !== "storage")) stop("\nThis database already holds something else. Nothing was changed. Look at the list above first.");

  console.log("\n1. Tables and rules");
  // The project's own copy of the CLI, with this token only. The Supabase login saved on this computer is not used or changed.
  execFileSync(process.execPath, [fileURLToPath(new URL("../node_modules/supabase/dist/supabase.js", import.meta.url)), "db", "push", `--remote=${env.PROJECT_REF}`, "--yes"], { cwd: here, stdio: "inherit", env: { ...process.env, SUPABASE_ACCESS_TOKEN: env.SUPABASE_ACCESS_TOKEN } });

  console.log("2. Sign-in and email");
  const page = name => readFileSync(new URL(`../supabase/templates/${name}.html`, import.meta.url), "utf8"), hosts = [env.SITE_HOST, env.ADMIN_HOST, env.OWNER_HOST, env.DEV_HOST];
  await api("/config/auth", "PATCH", {
    site_url: `https://${env.SITE_HOST}`, uri_allow_list: hosts.map(h => `https://${h}/auth/confirm**`).join(","),
    disable_signup: false, external_anonymous_users_enabled: false, mailer_autoconfirm: false, mailer_allow_unverified_email_sign_ins: false, mailer_otp_exp: 3600,
    password_min_length: 10, password_required_characters: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ:0123456789",
    rate_limit_email_sent: 100, mfa_totp_enroll_enabled: true, mfa_totp_verify_enabled: true,
    smtp_host: "smtp-relay.brevo.com", smtp_port: "587", smtp_user: env.BREVO_SMTP_LOGIN, smtp_pass: env.BREVO_SMTP_KEY, smtp_admin_email: env.SENDER_EMAIL, smtp_sender_name: env.SENDER_NAME || "EzyDhandha",
    mailer_subjects_confirmation: "Confirm your email for EzyDhandha", mailer_templates_confirmation_content: page("confirm"),
    mailer_subjects_recovery: "Choose a new EzyDhandha password", mailer_templates_recovery_content: page("new-password")
  });
  await api("/postgrest", "PATCH", { db_schema: "public" });

  console.log("3. Keys between the website and the database");
  for (const k of ["REPORT_KEY", "PAY_KEY"]) if (!env[k]) { env[k] = randomBytes(32).toString("hex"); text = new RegExp(`^${k}=.*$`, "m").test(text) ? text.replace(new RegExp(`^${k}=.*$`, "m"), `${k}=${env[k]}`) : `${text.trimEnd()}\n${k}=${env[k]}\n`; writeFileSync(file, text); }
  await sql(`select private.set_report_key(${quote(env.REPORT_KEY)}); select private.set_pay_key(${quote(env.PAY_KEY)});`);

  const keys = await api("/api-keys"), key = (keys.find(k => k.type === "publishable") ?? keys.find(k => k.name === "anon"))?.api_key;
  if (!key) stop("The project has no publishable key. Make one in Supabase under Project Settings, API Keys, then run this again.");
  writeFileSync(new URL("../.env.vercel", import.meta.url), Object.entries({ SUPABASE_URL: `https://${env.PROJECT_REF}.supabase.co`, SUPABASE_PUBLISHABLE_KEY: key, SITE_HOST: env.SITE_HOST, ADMIN_HOST: env.ADMIN_HOST, OWNER_HOST: env.OWNER_HOST, DEV_HOST: env.DEV_HOST, REPORT_KEY: env.REPORT_KEY, PAY_KEY: env.PAY_KEY }).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
  const after = await look(); if (after.skip) stop("Someone can sign in without a phone code. Empty private.no_code_people before going live.");
  console.log("\nDone. The settings for Vercel are in backend/.env.vercel");
}

else if (step === "admin") {
  need("SUPER_ADMIN_EMAIL", "OWNER_HOST");
  await sql(`select private.open_first_super_admin(${quote(env.SUPER_ADMIN_EMAIL)}, ${quote(env.SUPER_ADMIN_NAME ?? "")})`);
  console.log(`${env.SUPER_ADMIN_EMAIL} is now the super admin. To choose a password: https://${env.OWNER_HOST}/forgot`);
}
else stop("Choose one: npm run live -- check, npm run live -- setup, or npm run live -- admin");
