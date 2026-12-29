import { Bars, Months, Stack, Tiles, many } from "../charts";
import { Pal } from "../home";
import { when } from "../parts";
import { countryName } from "@/lib/identity";
import { POWERS, ROLE_NAMES, type Power, type Role } from "@/lib/hosts";
import { CAUSES, NO_CAUSES, STAGES, call, day, rs, saidNo } from "@/lib/orders";

type Member = { id: string; name: string; roles: Role[]; powers: Power[]; seen: string | null; today: boolean; strikes: number };
type Quote = { order: number; business_id: string; business: string; names: string; price: number; state: "waiting" | "change" | "no" | "closed"; cause: string | null; reason: string };
export type Numbers = { visits: { today: number; month: number; people: number; days: { day: string; n: number }[] }; building: { order: number; name: string; stage: number; business: string; due: string | null }[]; delivered: number; delivered_months: { month: string; n: number }[];
  accepted: number; refused: Quote[]; refunds: { asked: number; returned: number; declined: number }; causes: Record<string, number>; no_causes: Record<string, number>; team: Member[] };
export const ownerNumbers = () => call<Numbers>("owner_numbers");

const date = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d).toLocaleDateString("en-IN", { ...o, timeZone: "UTC" });
const STATE = { waiting: "Waiting for an answer", change: "Asked for a change", no: "Said no", closed: "Closed by our team" };
const has = (n: Numbers, r: Role) => n.team.filter(m => m.roles.includes(r));

export function AllNumbers({ n }: { n: Numbers }) {
  const devs = has(n, "developer"), admins = has(n, "admin"), buyers = new Set(n.refused.map(q => q.business_id)).size;
  return <div className="eight"><Tiles list={[["Website visits this month", n.visits.month.toLocaleString("en-IN")], ["Agents being built", String(n.building.length)], ["Agents delivered", String(n.delivered)], ["Buyers who did not accept our quote", String(buyers)],
    ["Core developers", String(devs.length)], ["Core developers here today", String(devs.filter(m => m.today).length)], ["Admins", String(admins.length)], ["Refund requests", String(n.refunds.asked + n.refunds.returned + n.refunds.declined)]]} /></div>;
}

export function AgentNumbers({ n }: { n: Numbers }) {
  const quotes = (["waiting", "change", "no", "closed"] as const).map(s => ({ key: s, name: STATE[s], n: n.refused.filter(q => q.state === s).length })), show = 10;
  return <><section><h2>Visits and agents</h2><div className="charts fill">
    <Months title="Website visits, last 7 days" bars={n.visits.days.map(d => ({ name: date(d.day, { weekday: "short" }), n: d.n, label: String(d.n), tip: `${date(d.day, { day: "numeric", month: "long" })}: ${many(d.n, "visit")}` }))} />
    <Months title="Agents delivered" bars={n.delivered_months.map(m => ({ name: new Date(m.month).toLocaleDateString("en", { month: "short", timeZone: "UTC" }), n: m.n, label: String(m.n), tip: `${date(m.month, { month: "long", year: "numeric" })}: ${many(m.n, "agent")}` }))} />
    <Bars title="Agents being built, by step" list={[2, 3, 4, 5, 6].map(s => { const c = n.building.filter(b => b.stage === s).length; return { key: String(s), name: STAGES[s], n: c, text: many(c, "agent") }; })} empty="" /></div>
    <p className="sub">Each browser counts as one visit a day. {many(n.visits.today, "visit")} today, and {many(n.visits.people, "different browser")} since we started counting. Agent sellers are not counted.</p>
    <h3>Agents being built</h3>{n.building.length ? <ul className="rows">{n.building.slice(0, show).map((b, i) => <li key={i}><span><b>{b.name}</b><small>EZ-{b.order}, for {b.business}</small></span><span>{STAGES[b.stage]}<small>{b.due ? `Due ${day(b.due)}` : "No date yet"}</small></span></li>)}</ul> : <p className="empty">No agent is being built.</p>}{n.building.length > show && <p className="sub">And {n.building.length - show} more.</p>}</section>
    <section><h2>Quotes not accepted</h2><div className="charts"><Bars title="Answers to our quotes" list={[{ key: "yes", name: "Accepted", n: n.accepted }, ...quotes].map(q => ({ ...q, text: many(q.n, "quote") }))} empty="" />
      <Bars title="Why buyers said no" list={NO_CAUSES.map(([key, name]) => ({ key, name, n: n.no_causes[key] ?? 0, text: many(n.no_causes[key] ?? 0, "order") }))} empty="" /></div>{n.refused.length ? <ul className="rows">{n.refused.slice(0, show).map(q => <li key={q.order}><span><b>{q.business}</b><small>EZ-{q.order}, {q.names}</small></span><span>{STATE[q.state]}{q.state === "no" ? <small>{saidNo({ said_no: q.cause, close_reason: q.reason })}</small> : q.state === "closed" && q.reason && <small>{q.reason}</small>}</span><b>{rs(q.price)}</b></li>)}</ul> : <p className="empty">Every buyer accepted their quote.</p>}{n.refused.length > show && <p className="sub">And {n.refused.length - show} more.</p>}</section>
    <section><h2>Refunds</h2><div className="charts"><Bars title="Why buyers want their money back" list={CAUSES.map(([key, name]) => ({ key, name, n: n.causes[key] ?? 0, text: many(n.causes[key] ?? 0, "request") }))} empty="" />
      <Stack title="What we answered" groups={[["Waiting", "Not decided yet"], ["Sent back", "The buyer got the money"], ["Declined", "The buyer got a reason"]]} count={[n.refunds.asked, n.refunds.returned, n.refunds.declined]} one="request" /></div></section></>;
}

export type Land = { country: string | null; people: number; buyers: number; sellers: number; developers: number };
export function CountryNumbers({ list }: { list: Land[] }) {
  const known = list.filter(c => c.country), sum = (k: "buyers" | "sellers" | "developers") => list.reduce((n, c) => n + c[k], 0), name = (c: Land) => c.country ? countryName(c.country) : "Not given yet", top = 8;
  return <section id="countries"><h2>People by country</h2>{list.length ? <><div className="eight"><Tiles list={[["Countries", String(known.length)], ["Agent buyers", String(sum("buyers"))], ["Agent sellers", String(sum("sellers"))], ["Core developers", String(sum("developers"))]]} /></div><div className="charts one"><Bars title="Where our people are" list={known.slice(0, top).map(c => ({ key: c.country!, name: name(c), n: c.people, text: c.people === 1 ? "1 person" : `${c.people} people` }))} empty="Nobody has given a country yet." /></div>
    <table className="money"><thead><tr><th>Country</th><th className="n">Agent buyers</th><th className="n">Agent sellers</th><th className="n">Core developers</th><th className="n">People</th></tr></thead><tbody>{list.map(c => <tr key={c.country ?? ""}><td>{name(c)}</td><td className="n" data-l="Agent buyers">{c.buyers}</td><td className="n" data-l="Agent sellers">{c.sellers}</td><td className="n" data-l="Core developers">{c.developers}</td><td className="n" data-l="People">{c.people}</td></tr>)}</tbody></table>
    <p className="sub">The country each person chose on their profile. Buyers count once they have a business profile, and sellers once they are approved. Someone who buys and sells is one person. Blocked accounts are left out.</p></> : <p className="empty">Nobody has a profile yet.</p>}</section>;
}

const Row = ({ m, link, children }: { m: Member; link?: boolean; children?: React.ReactNode }) => <li><span className="id"><Pal id={m.id} /><span><b>{link ? <a href={`/developers/${m.id}`}>{m.name}</a> : m.name}</b><small>{m.roles.map(r => ROLE_NAMES[r]).join(", ")}</small>{children}</span></span><span className={m.today ? "ok" : "mute"}>{m.today ? "Here today" : m.seen ? `Last here ${when(m.seen)}` : "Never signed in"}</span>{m.strikes > 0 && <b className="bad">{many(m.strikes, "strike")}</b>}</li>;
export function TeamNumbers({ n }: { n: Numbers }) {
  const admins = has(n, "admin"), devs = has(n, "developer");
  return <section><div className="head"><h2>Your team</h2><a className="btn" href="/team">Team and strikes</a></div>
    <h3>{many(admins.length, "admin")}</h3>{admins.length ? <ul className="rows">{admins.map(m => <Row key={m.id} m={m} link><small>{POWERS.filter(p => m.powers.includes(p[0])).map(p => p[1]).join(", ")}</small></Row>)}</ul> : <p className="empty">No admins yet.</p>}
    <h3>{many(devs.length, "core developer")}</h3>{devs.length ? <ul className="rows">{devs.map(m => <Row key={m.id} m={m} link />)}</ul> : <p className="empty">No core developers yet.</p>}</section>;
}
