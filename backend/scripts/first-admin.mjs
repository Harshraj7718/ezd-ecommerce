// Makes the first super admin on this computer: npm run first-admin -- name@example.com
import pg from "pg";
const email = process.argv[2];
if (!email) { console.log("Add the email address: npm run first-admin -- name@example.com"); process.exit(1); }
const db = new pg.Client({ connectionString: "postgresql://postgres:postgres@127.0.0.1:54322/postgres" });
try { await db.connect(); await db.query("select private.make_first_super_admin($1)", [email]); console.log(`${email} is now a super admin. Sign in at http://owner.localhost:3000`); }
catch (e) { console.log(e.message || "The backend is not running. Run: npm start"); process.exitCode = 1; }
finally { await db.end(); }
