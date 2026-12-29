import { Mail } from "@/app/face";
import { notFound } from "next/navigation";
import { TicketRows, people, projects, teamPage, tickets } from "./shell";
import { Groups } from "./groups";
import { StrikeList, strikes } from "./strikes";
import { readNews } from "./actions";
import { Chat } from "./client";
import { Tiles, many } from "../charts";
import { RowButton } from "../forms";
import { Pal } from "../home";
import { Activity } from "../parts";
import { bankCode, countryName } from "@/lib/identity";
import { call, day } from "@/lib/orders";
import { clock, isLate, isSoon, jobs, type Message, type Person, type Project, type Room, type StaffRecord, type TeamNews, type Work } from "@/lib/workspace";

// ---------- developers ----------
const inTeam = (list: Person[]) => [list.filter(p => p.roles.includes("developer")), list.filter(p => !p.roles.includes("developer"))];
const Row = ({ p }: { p: Person }) => <li><a className="order" href={`/developers/${p.id}`}><span className="id"><Pal id={p.id} /><span><b>{p.name}{p.is_me && " (you)"}</b><small>{p.employee_id && `${p.employee_id}. `}{jobs(p.roles)}. {!p.ready ? "Profile not completed yet" : p.last_in ? `Last signed in ${clock(p.last_in)}` : "Never signed in"}</small></span></span><span>{many(p.open, "open ticket")}<small>{p.done} closed</small></span><span className="mute">{p.projects.length ? p.projects.map(x => x.name).join(", ") : "No project yet"}</span></a></li>;
export const Developers = () => teamPage("developers", async lead => {
  const team = await people(), [dev, rest] = inTeam(team);
  return <><h1>Developers</h1><p className="sub">Who is on the team, what they work on and what they did. A super admin adds new developers under Team.</p>
    <section><h2>{many(dev.length, "core developer")}</h2>{dev.length ? <ul className="rows">{dev.map(p => <Row key={p.id} p={p} />)}</ul> : <p className="empty">No core developers yet.</p>}</section><Groups team={team} lead={lead} />{rest.length > 0 && <section><h2>Admins and super admins</h2><ul className="rows">{rest.map(p => <Row key={p.id} p={p} />)}</ul></section>}<Activity title="Who did what" work /></>;
});
export const Developer = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  return teamPage("developers", async lead => {
    const [team, work, given, staff] = await Promise.all([people(), tickets(), strikes(), lead ? call<StaffRecord | null>("team_staff", { p_user: id }) : null]), p = team.find(x => x.id === id); if (!p) notFound();
    const open = work.filter(w => !w.closed_at && w.for?.id === p.id), got = given.filter(s => s.user === p.id);
    return <><a className="back" href="/developers">Back to developers</a><div className="head"><div className="id"><Pal id={p.id} size={64} /><div><h1>{p.name}</h1><p className="sub">{jobs(p.roles)}{p.employee_id && `, ${p.employee_id}`}{p.groups.length > 0 && `. In ${p.groups.map(g => g.name).join(", ")}`}</p></div></div><div className="btns">{p.ready && <a className="btn main" href={`/board/new?for=${p.id}`}>Give a ticket</a>}{!p.is_me && <a className="btn" href={`/chat/u${p.id}`}>Send a message</a>}</div></div>
      <Tiles list={[["Open tickets", String(p.open)], ["Late", String(open.filter(isLate).length)], ["Closed", String(p.done)], ["Projects now", String(p.projects.length)]]} />
      {!p.ready && <p className="notice">{p.name} has not completed their profile yet. They can be given work after that.</p>}
      {got.length > 0 && <section><h2>Strikes</h2><p className="sub">Only {p.is_me ? "you" : p.name} and the super admins see this.</p><StrikeList list={got} /></section>}
      {staff && <section><h2>Profile</h2><div className="box"><dl><dt>Designation</dt><dd>{jobs(p.roles)}</dd><dt>Company ID</dt><dd>{staff.employee_id}</dd><dt>Email</dt><dd><Mail at={staff.email} /></dd><dt>Country</dt><dd>{countryName(staff.country)}</dd><dt>Name on the bank account</dt><dd>{staff.bank_name}</dd><dt>Bank account</dt><dd>{staff.bank_account}</dd><dt>{bankCode(staff.country)}</dt><dd>{staff.bank_code}</dd><dt>Profile completed</dt><dd>{day(staff.joined)}</dd></dl></div></section>}
      {p.projects.length > 0 && <section><h2>Projects</h2><ul className="rows">{p.projects.map(x => <li key={x.id}><span><a href={`/projects/${x.id}`}>{x.name}</a></span></li>)}</ul></section>}
      <section><h2>Open tickets</h2><TicketRows list={open} empty="Nothing is open." /></section><section><h2>Closed tickets</h2><TicketRows list={work.filter(w => w.closed_at && w.closed_by?.id === p.id).slice(0, 20)} empty="Nothing closed yet." /></section><Activity title={`What ${p.name} did`} user={p.id} /></>;
  });
};

// ---------- chat ----------
const GROUPS: [Room["kind"], string][] = [["all", ""], ["project", "Projects"], ["person", "People"]];
const Rooms = ({ rooms, on }: { rooms: Room[]; on: string }) => <nav className="rooms" aria-label="Chats">{GROUPS.map(([k, name]) => { const list = rooms.filter(r => r.kind === k); return list.length > 0 && <div key={k}>{name && <h2>{name}</h2>}{list.map(r => <a key={r.room} href={`/chat/${r.room}`} aria-current={r.room === on ? "page" : undefined}>{r.kind === "person" && <Pal id={r.room.slice(1)} size={32} />}<span>{r.name}</span>{r.unread > 0 && r.room !== on && <b className="num" aria-label={`${r.unread} new`}>{r.unread}</b>}</a>)}</div>; })}</nav>;
export const Chats = () => teamPage("chat", async () => <><h1>Team chat</h1><div className="chats list"><Rooms rooms={await call<Room[]>("chat_rooms")} on="" /><p className="mute pick-one">Choose a chat.</p></div></>);
export const ChatRoom = async ({ params }: { params: Promise<{ room: string }> }) => {
  const { room } = await params;
  return teamPage("chat", async () => {
    const rooms = await call<Room[]>("chat_rooms"), r = rooms.find(x => x.room === room); if (!r) notFound();
    const first = await call<Message[]>("read_chat", { p_room: room });
    return <><h1 className="wide-only">Team chat</h1><div className="chats"><Rooms rooms={rooms} on={room} /><div><div className="head"><div><a className="back small-only" href="/chat">All chats</a><h2>{r.name}</h2><p className="mute">{r.kind === "person" ? "Only the two of you can read this." : "Everyone on the team can read this. Write @ and a full name to call someone."}</p></div>{r.kind === "project" && <a className="btn" href={`/projects/${room.slice(1)}`}>Open the project</a>}</div>
      <Chat key={room} room={room} name={r.name} first={first.map(m => ({ ...m, when: clock(m.at) }))} /></div></div></>;
  });
};

// ---------- notifications ----------
export type Reminder = { key: string; title: string; text: string; href: string; hot: boolean };
// Tickets of this person that are late or due soon, and live projects without their code. Leads see everyone's late tickets.
export function reminders(work: Work[], list: Project[], me: string, lead: boolean): Reminder[] {
  const near = work.filter(w => isSoon(w) && (w.for?.id === me || (lead && isLate(w)) || (!w.for && isLate(w))));
  return [...near.sort((a, b) => a.due_on!.localeCompare(b.due_on!)).map(w => ({ key: `w${w.id}`, title: `${isLate(w) ? "Late" : "Due soon"}: ${w.title}`, text: `DEV-${w.id}, due ${day(w.due_on!)}, ${w.for ? w.for.id === me ? "for you" : `for ${w.for.name}` : "nobody has it yet"}`, href: `/board/${w.id}`, hot: isLate(w) })),
    ...list.filter(p => p.status === "live" && !p.repo).map(p => ({ key: `p${p.id}`, title: `${p.name} is live without its GitHub link`, text: "Add where the code was pushed", href: `/projects/${p.id}`, hot: false }))];
}
export const Reminders = ({ list }: { list: Reminder[] }) => <ul className="rows">{list.map(r => <li key={r.key}><span><b className={r.hot ? "bad" : ""}>{r.title}</b><small>{r.text}</small></span><a className="btn" href={r.href}>Open</a></li>)}</ul>;
export const Notifications = async ({ searchParams }: { searchParams: Promise<{ before?: string }> }) => {
  const b = String((await searchParams).before), before = /^\d{1,15}$/.test(b) ? Number(b) : null;
  return teamPage("notifications", async lead => {
    const [news, work, list, team] = await Promise.all([call<TeamNews[]>("team_notifications", { p_before: before }), tickets(), projects(), people()]), soon = before ? [] : reminders(work, list, team.find(p => p.is_me)!.id, lead);
    return <><div className="head"><div><h1>Notifications</h1><p className="sub">Tickets, projects and what admins and super admins changed.</p></div>{news.some(n => n.fresh) && <RowButton action={readNews} label="Mark all as read" values={{ upto: String(news[0].id) }} />}</div>
      {soon.length > 0 && <section><h2>Reminders</h2><Reminders list={soon} /></section>}
      <section><h2>{before ? "Older" : "Newest first"}</h2>{news.length ? <ul className="rows news">{news.map(n => <li key={n.id} className={n.fresh ? "fresh" : undefined}><span><a href={n.href}>{n.body}</a><small>{n.by ? `By ${n.by}` : "By the website itself"}{n.fresh && ", new"}</small></span><time dateTime={n.at}>{clock(n.at)}</time></li>)}</ul> : <p className="empty">Nothing yet.</p>}{news.length === 50 && <div className="acts"><a className="btn" href={`/notifications?before=${news[49].id}`}>Show older</a></div>}</section></>;
  });
};
