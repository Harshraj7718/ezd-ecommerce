// Fills an account on this computer with made-up orders, to see a busy dashboard: npm run demo -- name@example.com
import pg from "pg";
const email = process.argv[2], db = new pg.Client({ connectionString: "postgresql://postgres:postgres@127.0.0.1:54322/postgres" });
const one = async (q, v) => (await db.query(q, v)).rows[0];
if (!email) { console.log("Add the email address: npm run demo -- name@example.com"); process.exit(1); }
try {
  await db.connect(); await db.query("begin");
  const me = await one("select m.user_id, m.business_id from auth.users u join public.business_members m on m.user_id = u.id where lower(u.email) = lower($1)", [email]);
  if (!me) throw new Error("Open an account with this email first.");
  if (await one("select 1 from public.orders where business_id = $1", [me.business_id])) throw new Error("This account already has orders. Nothing was changed.");
  const order = async (bots, o) => {
    const cols = { business_id: me.business_id, placed_by: me.user_id, ...o }, keys = Object.keys(cols);
    const { id } = await one(`insert into public.orders (${keys}) values (${keys.map((_, i) => "$" + (i + 1))}) returning id`, Object.values(cols));
    for (const [i, b] of bots.entries()) await db.query("insert into public.order_bots select $1, id, name, $3 from public.bots where id = $2", [id, b, i + 1]);
    return id;
  };
  const day = n => new Date(Date.now() + n * 864e5), pay = (id, half, amount, on) => db.query("insert into public.payments (order_id, half, amount, method, paid_at) values ($1, $2, $3, 'Sample payment', $4)", [id, half, amount, on]);
  const say = (id, team, text, on) => db.query("insert into public.order_messages (order_id, author_id, from_team, body, at) values ($1, $2, $3, $4, $5)", [id, team ? null : me.user_id, team, text, on]);
  const live = await order(["cod-check"], { stage: 7, placed_at: day(-52), scope: "Confirms cash on delivery orders before you pack them.", price: 18000, days: 14, team: "Zariva AI, team A", accepted_at: day(-50), ready_at: day(-38), work_accepted_at: day(-37), live_at: day(-36), due_on: day(-36) });
  await pay(live, 1, 9000, day(-49)); await pay(live, 2, 9000, day(-36));
  const build = await order(["product-photo"], { stage: 4, placed_at: day(-17), scope: "Clean product photos from phone pictures, up to 300 a month.", price: 28000, days: 21, team: "Zariva AI, team A", accepted_at: day(-16), due_on: day(6) });
  await pay(build, 1, 14000, day(-15));
  await say(build, true, "Hello! Please send your product list so we can set the photo names.", day(-3)); await say(build, false, "Sure, I will send it today.", day(-2));
  await db.query("insert into public.order_files (order_id, label) values ($1, 'Product list')", [build]);
  await order(["whatsapp-sales", "size-finder"], { stage: 1, placed_at: day(-3), note: "We sell kurtas and dresses. Most buyers ask about size.", scope: "Both bots on your WhatsApp number, linked to your stock sheet. Staff training included.", price: 40000, days: 14 });
  await order(["returns"], { placed_at: day(-1), note: "Most returns are for size." });
  const t = await one("insert into public.tickets (business_id, opened_by, title) values ($1, $2, 'How do I add my sister to the account?') returning id", [me.business_id, me.user_id]);
  await db.query("insert into public.ticket_messages (ticket_id, author_id, from_team, body) values ($1, $2, false, 'She packs the orders and needs to see them too.'), ($1, null, true, 'Open Business profile and choose Add a person.')", [t.id, me.user_id]);
  await db.query("update public.businesses set name = 'Meera Boutique (sample)' where id = $1 and name = ''", [me.business_id]);
  await db.query("commit"); console.log("Done. Open http://localhost:4173/account");
} catch (e) { console.log(e.message || "The backend is not running. Run: npm start"); process.exitCode = 1; }
finally { await db.end(); }
