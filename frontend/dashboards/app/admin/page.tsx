import { Activity, Status } from "../parts";
import { MyStrikes } from "../team/strikes";
import { ToApprove } from "../team/approvals";
import { WhoWorks } from "../team/groups";
import { DeveloperWork } from "../team/charts";
import { Bars, Months, Stack, lastMonths, many } from "../charts";
import { Bento, Feature, Home, Meter, TeamSide } from "../home";
import { Icon } from "../nav";
import { ICONS, adminPage } from "./parts";
import { NO_CAUSES, day } from "@/lib/orders";
import type { Power } from "@/lib/hosts";
import { jobs, late, needsQuote } from "@/lib/admin";

export const metadata = { title: "Admin" };
export default () => adminPage("today", ({ me, can, orders, tickets, refunds, builders, agents, payouts }) => {
  const list = jobs(orders, tickets, refunds, builders, agents, payouts), numbers = ([["orders", "Quotes to send", orders.filter(needsQuote).length, "/orders?show=quote"], ["orders", "Late orders", orders.filter(late).length, "/orders?show=late"], ["reviews", "Agent sellers and agents to check", builders.filter(b => b.status === "sent").length + agents.filter(a => a.status === "sent").length, "/builders"],
    ["support", "Tickets to answer", tickets.filter(t => t.is_open && !t.answered).length, "/tickets"], ["orders", "Refunds to decide", refunds.filter(r => r.status === "asked" && r.can_decide).length, "/refunds"]] as [Power, string, number, string][]).filter(n => can(n[0]));
  const steps = orders.filter(o => !o.closed_at);
  const live = steps.filter(o => o.stage === 7), sent = orders.filter(o => o.stage > 0), going = steps.filter(o => o.stage < 7), signs: Record<string, string> = { "Quotes to send": "orders", "Late orders": "today", "Tickets to answer": "tickets", "Refunds to decide": "refunds" };
  return <><div className="head"><div><h1>Today</h1><p className="sub">Hello, {me.name}. {list.length ? `${many(list.length, "thing")} to do.` : "Nothing is waiting for you."}</p></div><div className="btns">{can("orders") && <a className="btn" href="/orders">All orders</a>}{can("reviews") && <a className="btn main" href="/shop/new">Add an agent</a>}</div></div><MyStrikes />
    <Home side={<TeamSide />}><div className="queue">{numbers.map(([, name, n, href]) => <a key={name} href={href} className={n ? "" : "zero"}><span className="ring"><Icon d={ICONS[signs[name] ?? "builders"]} /></span><b>{n}</b>{name}</a>)}</div>
    {can("orders") && <Bento first={<Feature title="Orders" label="In progress" value={String(going.length)} more={[["Late", String(orders.filter(late).length)], ["Live", String(live.length)], ["All orders", String(orders.length)]]}><Months title="New orders each month" bars={lastMonths().map(m => { const n = orders.filter(o => m.has(o.placed_at)).length; return { name: m.name, n, label: String(n), tip: `${m.full}: ${many(n, "order")}` }; })} /></Feature>}>
      <Meter title="Quotes sent" done={["Sent", `${sent.length} of ${orders.length}`]} left={["Still to send", String(orders.filter(o => o.stage === 0 && !o.closed_at).length)]} part={sent.length} whole={orders.length} /><div className="charts one"><Stack title="Orders by step" groups={[["Not started", "Waiting for a quote, a yes or the first half"], ["Being built", "Paid and in work"], ["Live", "Handed over"]]} count={[steps.filter(o => o.stage < 2).length, steps.filter(o => o.stage >= 2 && o.stage < 7).length, steps.filter(o => o.stage >= 7).length]} one="order" /></div></Bento>}
    <section><h2>Do these first</h2>{list.length ? <ul className="rows">{list.map(j => <li key={j.key}><span><b className={j.hot ? "bad" : ""}>{j.title}</b><small>{j.text}, since {day(j.since)}</small></span><a className="btn" href={j.href}>{j.button}</a></li>)}</ul> : <p className="empty">Nothing is waiting for you.</p>}</section></Home>
    <ToApprove />
    {can("orders") && <section><h2>Quotes</h2><div className="charts fill"><Bars title="Why buyers said no to a quote" list={NO_CAUSES.map(([key, name]) => { const n = orders.filter(o => o.said_no === key).length; return { key, name, n, text: many(n, "order") }; })} empty="" /></div></section>}
    <WhoWorks /><DeveloperWork />
    <Activity title="Admin activity" /><Status /></>;
});
