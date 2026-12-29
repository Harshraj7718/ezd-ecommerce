import type { ReactNode } from "react";
import { signOut } from "./actions";
import { ThemeButton } from "./forms";
import { Mail, Face } from "./face";
import { Dock, Finder, Icon, Me, Pills, Rail, type Link } from "./nav";
import { myCard } from "@/lib/card";
import { backend, type Access } from "@/lib/server";
import { ROLE_NAMES, type Role } from "@/lib/hosts";
import { STAGES } from "@/lib/orders";
import { STATES, STATUS } from "@/lib/workspace";

export const Logo = ({ href }: { href: string }) => <a className="brand" href={href} aria-label="EzyDhandha">
  <img className="logo on-dark" src="/assets/logo-full-white.svg" alt="" width={174} height={31} /><img className="logo on-light" src="/assets/logo-full-black.svg" alt="" width={174} height={31} /></a>;

// Sign-in, sign-up and the other one-form pages
export const Door = ({ title, children }: { title: string; children: ReactNode }) => <main className="door"><Logo href="/" /><div className="box"><h1>{title}</h1>{children}</div></main>;

// Client or builder. It only decides which part of the account comes first. It is hidden when someone is on the way to a page, such as an order or an invite.
export const asBuilder = (as?: string, next?: string) => as === "builder" || next === "/builder";
export const Choice = ({ page, builder }: { page: string; builder: boolean }) => <><nav className="as" aria-label="Kind of account"><a href={page} aria-current={builder ? undefined : "true"}>Agent buyer</a><a href={`${page}?as=builder`} aria-current={builder ? "true" : undefined}>Agent seller</a></nav>
  <p className="sub">{builder ? "Sell the agents you build." : "Order bots for your business."}</p></>;

export const Email = () => <label className="field"><span>Email address</span><input type="email" name="email" autoComplete="email" required maxLength={254} /></label>;
export const Password = ({ fresh }: { fresh?: boolean }) => <label className="field"><span>{fresh ? "New password" : "Password"}</span>
  <input type="password" name="password" autoComplete={fresh ? "new-password" : "current-password"} required minLength={fresh ? 10 : undefined} maxLength={72} />
  {fresh && <small>At least 10 characters, with a letter and a number.</small>}</label>;

// The frame of the three team dashboards. main is the menu on top, work the rail at the side. Clients and builders get the shop around them instead: see store.tsx
export async function Shell({ me, label, on = "", main, work = [], children }: { me: Access; label: string; on?: string; main?: Link[]; work?: Link[]; children: ReactNode }) {
  const out = <form action={signOut}><button className="btn">Sign out</button></form>;
  if (!main) return <><header className="top"><Logo href="/" /><span className="role">{label}</span><div className="end"><ThemeButton /><span className="who">{me.name}</span>{out}</div></header><main className="page">{children}</main></>;
  const c = await myCard(), rail = work.filter(l => l.key !== "notifications"), bell = work.find(l => l.key === "notifications");
  return <><a className="skip" href="#main">Skip to content</a>
    <header className="top team"><Logo href="/" /><Pills list={main} on={on} label={label} />
      <div className="end"><Finder list={[...main, ...work]} orders={main.some(l => l.key === "orders")} />{bell && <a className="round" href={bell.href} aria-label={bell.count ? `Notifications, ${bell.count} new` : "Notifications"} aria-current={on === bell.key ? "page" : undefined}><Icon d={bell.icon} />{!!bell.count && <b className="dot">{bell.count > 99 ? "99+" : bell.count}</b>}</a>}
        <span className="wide-only"><ThemeButton /></span>
        <Me face={c.avatar} name={c.name}><div className="holder"><Face n={c.avatar} size={52} /><div><b>{c.name}</b><small>{c.job}</small></div></div><dl><dt>Email</dt><dd><Mail at={c.email} /></dd><dt>Company ID</dt><dd>{c.company_id ?? "Not given yet"}</dd></dl><div className="only-phone theme-row">Colour theme<ThemeButton /></div><a className="btn" href="/my-details">My details</a><a className="btn" href="/new-password">Change password</a>{out}</Me></div></header>
    <div className={rail.length ? "frame" : "frame alone"}>{rail.length > 0 && <Rail list={rail} on={on} />}<main id="main" tabIndex={-1}>{children}</main></div>{main.length + work.length > 1 && <Dock main={main} work={work} on={on} />}</>;
}

// What a super admin wants every client and builder to know
export async function Notice() {
  const { data } = await (await backend()).rpc("site_status");
  return data?.notice ? <p className="notice" role="status">{data.notice}</p> : null;
}

export const NoAccess = ({ me, label }: { me: Access; label: string }) => <Shell me={me} label={label}><h1>This account cannot open this page</h1><p className="sub">Sign out, then sign in with the account that has access. If you need access, ask a super admin.</p></Shell>;

const WORDS: Record<string, (d: Record<string, string>, who: string) => string> = {
  account_created: () => "Account opened",
  team_signed_in: () => "Signed in",
  login_created: (d, who) => `Created a login for ${who} as ${role(d.role)}`,
  password_set: (_, who) => `Set a new password for ${who}`,
  invite_sent: d => `Invited ${d.email} as ${role(d.role)}`,
  invite_cancelled: d => `Cancelled the invite for ${d.email} as ${role(d.role)}`,
  invite_accepted: d => `Joined as ${role(d.role)}`,
  role_removed: (d, who) => `Removed ${who} as ${role(d.role)}`,
  signed_out_everywhere: (_, who) => `Signed ${who} out on every device`,
  first_super_admin: () => "Became the first super admin",
  order_placed: d => `Sent order EZ-${d.order}`,
  quote_accepted: d => `Accepted the quote for EZ-${d.order}`,
  quote_declined: d => `Said no to the quote for EZ-${d.order}`,
  work_accepted: d => `Accepted the work for EZ-${d.order}`,
  change_asked: d => `Asked for a change on EZ-${d.order}`,
  file_sent: d => `Sent a file for EZ-${d.order}`,
  question_asked: d => `Asked question T-${d.ticket}`,
  refund_asked: d => `Asked for ₹${money(d.amount)} back on EZ-${d.order}`,
  quote_sent: d => `Sent a quote of ₹${money(d.price)} for EZ-${d.order}`,
  paid_online: d => `₹${money(d.amount)} paid online for EZ-${d.order}`,
  payment_recorded: d => `Recorded ₹${money(d.amount)} for EZ-${d.order}`,
  order_moved: d => `Moved EZ-${d.order} to ${STAGES[Number(d.step)]}`,
  work_ready: d => `Marked EZ-${d.order} ready to try`,
  team_set: d => `Set the team or date for EZ-${d.order}`,
  file_asked: d => `Asked for a file on EZ-${d.order}`,
  order_closed: d => `Closed EZ-${d.order}`,
  ticket_answered: d => `Answered T-${d.ticket}`,
  ticket_closed: d => `Closed T-${d.ticket}`,
  ticket_opened_again: d => `Opened T-${d.ticket} again`,
  refund_returned: d => `Sent ₹${money(d.amount)} back for EZ-${d.order}`,
  refund_declined: d => `Declined a refund of ₹${money(d.amount)} for EZ-${d.order}`,
  bot_on_sale: d => `Put ${d.bot} on sale`,
  bot_off_sale: d => `Took ${d.bot} off sale`,
  builder_applied: () => "Applied as a seller",
  bank_changed: () => "Changed the bank details",
  agent_sent: d => `Sent ${d.agent} to be checked`,
  agent_paused: d => `Paused ${d.agent}`,
  agent_resumed: d => `Put ${d.agent} back on sale`,
  builder_approved: (_, who) => `Approved ${who} as a seller`,
  builder_sent_back: (_, who) => `Asked ${who} to fix the application`,
  builder_rejected: (_, who) => `Did not accept ${who} as a seller`,
  bank_checked: (_, who) => `Checked the new bank details of ${who}`,
  agent_approved: d => `Approved ${d.agent}`,
  agent_sent_back: d => `Sent ${d.agent} back with comments`,
  agent_rejected: d => `Did not accept ${d.agent}`,
  payout_prepared: (d, who) => `Prepared a payout of ₹${money(d.amount)} for ${who}`,
  payout_paid: (d, who) => `Paid ₹${money(d.amount)} to ${who}`,
  payout_declined: (d, who) => `Stopped a payout of ₹${money(d.amount)} for ${who}`,
  appeal_sent: () => "Asked us to look at an answer again",
  appeal_opened: (_, who) => `Said yes to the appeal of ${who}`,
  appeal_declined: (_, who) => `Said no to the appeal of ${who}`,
  powers_set: (d, who) => `Set the work of ${who} to ${d.powers}`,
  code_reset: (_, who) => `Reset the phone code of ${who}`,
  strike_sent: (d, who) => `Sent strike ${d.number} to ${who}: ${d.reason}`,
  strike_taken_back: (_, who) => `Took back a strike of ${who}`,
  person_blocked: (d, who) => `Blocked ${who}: ${d.reason}`,
  person_unblocked: (_, who) => `Unblocked ${who}`,
  rule_changed: d => d.rule === "orders_open" ? (d.to === "1" ? "Turned new orders on" : "Paused new orders") : d.rule === "builders_open" ? (d.to === "1" ? "Turned agent seller applications on" : "Turned agent seller applications off")
    : d.rule === "refund_limit" ? `Changed the refund limit from ₹${money(d.from)} to ₹${money(d.to)}` : d.rule === "commission" ? `Changed the commission from ${d.from}% to ${d.to}%` : `Changed the payout wait from ${d.from} to ${d.to} days`,
  notice_set: d => `Showed the notice "${d.text}"`,
  contact_changed: () => "Changed the contact details",
  notice_removed: () => "Took the notice away",
  error_fixed: d => `Marked error ${d.error} as fixed`,
  profile_completed: d => `Completed their profile and got the employee ID ${d.employee}`,
  own_bank_changed: () => "Changed their own bank details",
  work_raised: d => `Raised DEV-${d.work}: ${d.title}`,
  work_moved: d => `Moved DEV-${d.work} to ${STATES.find(x => x[0] === d.to)?.[1] ?? d.to}: ${d.title}`,
  work_given: d => `Gave DEV-${d.work} to ${d.to}: ${d.title}`,
  work_changed: d => `Changed the date or urgency of DEV-${d.work}: ${d.title}`,
  work_closed: d => `Closed DEV-${d.work}: ${d.title}`,
  work_sent: d => `Finished DEV-${d.work} and asked for approval: ${d.title}`,
  work_approved: d => `Approved DEV-${d.work}: ${d.title}`,
  work_returned: d => `Sent DEV-${d.work} back: ${d.title}`,
  work_opened: d => `Opened DEV-${d.work} again: ${d.title}`,
  project_added: d => `Added the project ${d.name}`,
  project_changed: d => `Changed the project ${d.name}`,
  project_linked: d => `Added the GitHub link of ${d.name}`,
  project_moved: d => `Moved ${d.name} to ${STATUS[d.to as keyof typeof STATUS] ?? d.to}`,
  project_asked: d => `Asked for approval that ${d.name} is done`,
  project_returned: d => `Did not approve ${d.name} yet`,
  project_given: d => d.to === "nobody" ? `Took ${d.name} back from its group` : `Gave ${d.name} to the group ${d.to}`,
  group_added: d => `Made the group ${d.name}`,
  group_changed: d => `Changed the group ${d.name}`,
  group_deleted: d => `Deleted the group ${d.name}`,
  shop_agent_added: d => `Added ${d.bot} to the shop`,
  shop_agent_changed: d => `Changed ${d.bot} in the shop`,
  business_saved: () => "Changed the business details",
  staff_invited: d => `Invited ${d.email} to the business`,
  staff_joined: () => "Joined a business",
  staff_removed: (_, who) => `Removed ${who} from the business`
};
const money = (n: string) => Number(n).toLocaleString("en-IN");
const role = (r: string) => (ROLE_NAMES[r as Role] ?? r).toLowerCase();
export const when = (t: string) => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

// Without work, project or user it is the activity log of the open dashboard. With one of them it is who did what on projects and tickets.
export async function Activity({ title, area, before, older, work, project, user }: { title: string; area?: string; before?: number; older?: (id: number) => string; work?: boolean; project?: number; user?: string }) {
  const size = older ? 50 : 30, { data, error } = await (await backend()).rpc(work || project || user ? "work_log" : "read_activity", { p_limit: size, ...(area && { p_area: area }), ...(before && { p_before: before }), ...(project && { p_project: project }), ...(user && { p_user: user }) });
  if (error) return <section><h2>{title}</h2><p className="empty">This list could not be loaded. Reload the page.</p></section>;
  return <section><h2>{title}</h2>{data.length ? <ul className="rows">{data.map((r: { id: number; at: string; action: string; actor: string | null; subject: string | null; details: Record<string, string> }) =>
    <li key={r.id}><span><b>{WORDS[r.action]?.(r.details, r.subject ?? "a closed account") ?? r.action}</b><small>{r.actor ?? (r.action.startsWith("project_") ? "The website itself" : "Closed account")}</small></span><time dateTime={r.at}>{when(r.at)}</time></li>)}</ul> : <p className="empty">Nothing here yet.</p>}{older && data.length === size && <div className="acts"><a className="btn" href={older(data[size - 1].id)}>Show older</a></div>}</section>;
}

export async function Status() {
  const started = Date.now(), db = await backend();
  const [{ data, error }, auth] = await Promise.all([db.rpc("system_status"),
    fetch(`${process.env.SUPABASE_URL}/auth/v1/health`, { headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY! }, cache: "no-store", signal: AbortSignal.timeout(4000) }).then(r => r.ok, () => false)]);
  const row = (name: string, ok: boolean, note: string) => <li><span><b>{name}</b><small>{note}</small></span><span className={ok ? "ok" : "bad"}>{ok ? "Working" : "Not working"}</span></li>;
  return <section><h2>System status</h2><ul className="rows">
    {row("Database", !error, error ? "It did not answer" : `Answered in ${Date.now() - started} ms. Using ${data.size_mb} MB`)}
    {row("Sign-in", auth, auth ? "People can sign in" : "People may not be able to sign in")}</ul>
    {data && <p className="sub">Running since {when(data.started)}. Last database change: {data.last_change}.</p>}</section>;
}

// The top of the client and builder home, like the banner on the website: a greeting, the one thing to do next, and a photo.
const greeting = () => { const h = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Kolkata" })) % 24; return h >= 5 && h < 12 ? "Good morning" : h >= 12 && h < 17 ? "Good afternoon" : "Good evening"; };
export const Hero = ({ name, title, text, pic, children }: { name: string; title: string; text: ReactNode; pic?: string; children?: ReactNode }) => <div className={pic ? "hero has-pic" : "hero"}><div><h1>{`${greeting()}, ${name}`}</h1><h2>{title}</h2><p>{text}</p>{children && <div className="acts">{children}</div>}</div>
  {pic && <img src={`/assets/img/cards/${pic}.jpg`} alt="" width={400} height={400} />}</div>;

// A builder's own links open in a new tab. The database only stores links that start with https://
export const WorkLinks = ({ b }: { b: { portfolio?: string; github?: string; linkedin?: string } }) => <>{b.portfolio && <a className="btn" href={b.portfolio} target="_blank" rel="noopener noreferrer nofollow">Open the website</a>}{b.github && <a className="btn" href={b.github} target="_blank" rel="noopener noreferrer nofollow">Open GitHub</a>}{b.linkedin && <a className="btn" href={b.linkedin} target="_blank" rel="noopener noreferrer nofollow">Open LinkedIn</a>}</>;
// For the team. path is where that team address hands out the file, always as a download.
export const WorkFiles = ({ files, user }: { files?: { id: string; name: string }[]; user: string }) => files?.length ? <ul className="rows">{files.map(f => <li key={f.id}><span><a href={`/work/${user}/${f.id}`}>{f.name}</a></span><span className="mute">Download</span></li>)}</ul> : null;

// The same kinds of business as on the website, with the same photos
const KINDS = [["Online shops", "online-shops", "whatsapp-sales"], ["Restaurants", "restaurants", "order-taking"], ["Clinics", "clinics", "appointments"], ["Real estate", "real-estate", "site-visit-booking"], ["Salons and gyms", "salons-and-gyms", "chair-booking"], ["Coaching and tuition", "coaching-and-tuition", "trial-class"]];
export const Kinds = ({ title }: { title: string }) => <section><div className="head"><h2>{title}</h2><a className="back" href="/bots/">See all bots</a></div><ul className="kinds">{KINDS.map(([name, page, pic]) => <li key={page}><a href={`/${page}/`}><img src={`/assets/img/cards/${pic}.jpg`} alt="" width={400} height={400} loading="lazy" /><b>{name}</b></a></li>)}</ul></section>;
