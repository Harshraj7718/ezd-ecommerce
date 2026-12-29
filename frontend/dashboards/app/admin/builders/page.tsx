import { adminPage } from "../parts";
import { day, rs } from "@/lib/orders";
import { slow, type AgentRow } from "@/lib/admin";

const Agent = ({ a }: { a: AgentRow }) => <li><a className="order" href={`/agents/${a.id}`}><span><b>{(a.draft ?? a.live)?.name ?? `AG-${a.id}`}</b><small>{a.by}, AG-{a.id}</small></span><span>{rs((a.draft ?? a.live)?.price ?? 0)}</span><span className={a.status === "sent" && slow(a.sent_at) ? "bad" : a.status === "sent" ? "hot" : "mute"}>{a.status === "sent" ? `${a.live ? "Update" : "New"}, sent ${day(a.sent_at)}` : a.status === "changes" ? "Waiting for the seller" : a.status === "rejected" ? "Not accepted" : a.hidden ? "Off sale" : a.paused ? "Paused by seller" : a.live ? "Live" : "Taken back"}</span></a></li>;
export const metadata = { title: "Agent sellers" };
export default () => adminPage("builders", ({ builders, agents }) => {
  const wait = agents.filter(a => a.status === "sent"), rest = agents.filter(a => a.status !== "sent"), fresh = builders.filter(b => b.status === "sent"), others = builders.filter(b => b.status !== "sent");
  return <><h1>Agent sellers</h1><p className="sub">We promise an answer in 3 working days. Late ones turn red.</p>
    <section><h2>Applications to check</h2>{fresh.length ? <ul className="rows">{fresh.map(b => <li key={b.id}><a className="order" href={`/builders/${b.id}`}><span><b>{b.name}</b><small>{b.person}, {b.email}</small></span><span /><span className={slow(b.sent_at) ? "bad" : "hot"}>Sent {day(b.sent_at)}</span></a></li>)}</ul> : <p className="empty">No applications to check.</p>}</section>
    <section><h2>Agents to check</h2>{wait.length ? <ul className="rows">{wait.map(a => <Agent key={a.id} a={a} />)}</ul> : <p className="empty">No agents to check.</p>}</section>
    {others.length > 0 && <section><h2>All sellers</h2><ul className="rows">{others.map(b => <li key={b.id}><a className="order" href={`/builders/${b.id}`}><span><b>{b.name}</b><small>{b.person}, {b.email}</small></span><span>{b.agents} live</span><span className={b.status === "approved" && !b.bank_ok ? "hot" : "mute"}>{b.status === "changes" ? "Waiting for the seller" : b.status === "rejected" ? "Not accepted" : b.blocked ? "Blocked" : !b.can_sell ? "Closed" : !b.bank_ok ? "New bank details" : "Approved"}</span></a></li>)}</ul></section>}
    {rest.length > 0 && <section><h2>Other agents</h2><ul className="rows">{rest.map(a => <Agent key={a.id} a={a} />)}</ul></section>}</>;
});
