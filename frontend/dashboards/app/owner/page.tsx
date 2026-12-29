import { ToApprove } from "../team/approvals";
import { WhoWorks } from "../team/groups";
import { DeveloperWork } from "../team/charts";
import { Months, Stack } from "../charts";
import { Bento, Feature, Home, Meter, TeamSide } from "../home";
import { ownerPage } from "./parts";
import { CountryNumbers, type Land, AgentNumbers, AllNumbers, TeamNumbers, ownerNumbers } from "./numbers";
import { Status } from "../parts";
import { call, rs } from "@/lib/orders";

type Month = { month: string; received: number; returned: number; paid_out: number; commission: number; orders: number; clients: number };
const name = (m: Month) => new Date(m.month).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const mon = (m: Month) => new Date(m.month).toLocaleDateString("en", { month: "short", timeZone: "UTC" });
const short = (n: number) => n >= 1000 ? `₹${Math.round(n / 100) / 10}k` : rs(n);
export const metadata = { title: "Super admin" };
export default () => ownerPage("overview", async ({ me, toPay, large, open }) => {
  const [n, team, all, lands] = await Promise.all([call<{ open: number; late: number; months: Month[] }>("business_numbers"), call<{ role: string; has_code: boolean }[]>("list_team"), ownerNumbers(), call<Land[]>("people_by_country")]), [now, last] = n.months, owners = team.filter(m => m.role === "super_admin").length;
  const todo: [string, string, string, string][] = [...toPay.map(y => [`Pay ${rs(y.amount)} to ${y.builder}`, `PO-${y.id}, prepared by ${y.prepared_by ?? "a closed account"}`, "/money", "Look at it"] as [string, string, string, string]),
    ...large.map(r => [`Refund of ${rs(r.amount)}`, `${r.business}, EZ-${r.order_id}`, "/money", "Look at it"] as [string, string, string, string]), ...open.map(a => [`Appeal from ${a.builder}`, a.agent ? `About ${a.agent}` : "About the application", "/appeals", "Read it"] as [string, string, string, string])];
  if (owners < 2) todo.push(["Invite a second super admin", "If you lose your phone, only another super admin can let you back in", "/team", "Invite"]);
  const numbers: [string, string, string][] = [["Commission earned", rs(now.commission), rs(last.commission)], ["Orders", String(now.orders), String(last.orders)], ["New agent buyers", String(now.clients), String(last.clients)]];
  const six = [...n.months].reverse();
  const said = all.accepted + all.refused.length;
  return <><div className="head"><div><h1>Overview</h1><p className="sub">Hello, {me.name}. {n.open} {n.open === 1 ? "order" : "orders"} in progress, {n.late ? <b className="bad">{n.late} late</b> : "none late"}.</p></div><div className="btns"><a className="btn" href="/money">Money</a><a className="btn main" href="/team">Add a person</a></div></div>
    <Home side={<TeamSide />}><Bento first={<Feature title="Money" label={`Received in ${name(now)}`} value={rs(now.received)} more={numbers.map(([label, value, before]) => [label, value, `${before} last month`])}><Months title="Money received each month" bars={six.map(m => ({ name: mon(m), n: m.received, label: short(m.received), tip: `${name(m)}: ${rs(m.received)} received` }))} /></Feature>}>
      <Meter title="Quotes accepted" done={["Accepted", `${all.accepted} of ${said}`]} left={["Not accepted", String(all.refused.length)]} part={all.accepted} whole={said} />
      <div className="charts one"><Stack title="Our agents" groups={[["Being built", "Paid and in work"], ["Delivered", "Live with the buyer"]]} count={[all.building.length, all.delivered]} one="agent" /></div></Bento>
    <AllNumbers n={all} />
    <section><h2>Waiting for you</h2>{todo.length ? <ul className="rows">{todo.map(([title, text, href, button], i) => <li key={i}><span><b>{title}</b><small>{text}</small></span><a className="btn" href={href}>{button}</a></li>)}</ul> : <p className="empty">Nothing is waiting for you.</p>}</section></Home>
    <ToApprove />
    <section><h2>Last six months</h2><div className="charts fill"><Months title="Orders" bars={six.map(m => ({ name: mon(m), n: m.orders, label: String(m.orders), tip: `${name(m)}: ${m.orders} orders` }))} /></div><table className="money"><thead><tr><th>Month</th><th className="n">Received</th><th className="n">Sent back</th><th className="n">Paid to sellers</th><th className="n">Commission</th><th className="n">Orders</th><th className="n">New agent buyers</th></tr></thead><tbody>{n.months.map(m => <tr key={m.month}><td>{name(m)}</td>
      <td className="n" data-l="Received">{rs(m.received)}</td><td className="n" data-l="Sent back">{rs(m.returned)}</td><td className="n" data-l="Paid to sellers">{rs(m.paid_out)}</td><td className="n" data-l="Commission">{rs(m.commission)}</td><td className="n" data-l="Orders">{m.orders}</td><td className="n" data-l="New agent buyers">{m.clients}</td></tr>)}</tbody></table>
      <p className="sub">Before GST. Commission counts once the buyer has paid in full and accepted the work.</p></section>
    <CountryNumbers list={lands} /><AgentNumbers n={all} /><TeamNumbers n={all} /><WhoWorks /><DeveloperWork /><Status /></>;
});
