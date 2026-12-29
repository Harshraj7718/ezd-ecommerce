import type { ReactNode } from "react";
import { Bento, Feature, Home, Meter } from "../home";
import { Months, Stack, lastMonths, many } from "../charts";
import { Pic } from "./parts";
import { STAGES, code, day, names, rs, todo, type Order } from "@/lib/orders";

const GROUPS = [["Live", "Working for your business"], ["Being built", "Paid to start, our team is on it"], ["Not started", "Waiting for a quote or the first half"]];
const group = (o: Order) => o.stage === 7 ? 0 : o.stage > 1 ? 1 : 2;
const back = (o: Order) => o.payments.flatMap(p => p.refunds).filter(r => r.status === "returned").reduce((n, r) => n + r.amount, 0);
const spent = (o: Order) => o.payments.reduce((n, p) => n + p.amount, 0) - back(o);
// Only what was agreed in an accepted quote and is not paid yet
const left = (o: Order) => o.accepted_at && !o.closed_at ? o.price! - o.payments.reduce((n, p) => n + p.amount, 0) : 0;
const short = (n: number) => n ? "₹" + n.toLocaleString("en-IN", { notation: "compact", maximumFractionDigits: 1 }).replace("T", "K") : "0";

export function Overview({ orders, side, children }: { orders: Order[]; side: ReactNode; children?: ReactNode }) {
  const open = orders.filter(o => !o.closed_at), count = GROUPS.map((_, g) => open.filter(o => group(o) === g).reduce((n, o) => n + o.bots.length, 0)), money = orders.filter(o => o.accepted_at && (!o.closed_at || spent(o) > 0));
  const bars = lastMonths().map(m => { const n = orders.flatMap(o => o.payments).filter(p => m.has(p.paid_at)).reduce((x, p) => x + p.amount, 0); return { name: m.name, n, label: short(n), tip: `${m.full}: ${rs(n)} paid` }; });
  const paid = orders.reduce((n, o) => n + spent(o), 0), rest = orders.reduce((n, o) => n + left(o), 0);
  return <><Home side={side}><Bento first={<Feature title="Overview" label="Paid so far" value={rs(paid)} more={[["Still to pay", rs(rest)], ["Agents ordered", String(count[0] + count[1] + count[2])], ["Live", String(count[0])]]}><Months title="Paid each month" bars={bars} /></Feature>}>
      <Meter title="Your payments" done={["Paid", rs(paid)]} left={["Still to pay", rs(rest)]} part={paid} whole={paid + rest} /><div className="charts one"><Stack title="Your agents" groups={GROUPS} count={count} one="agent" /></div></Bento>{children}</Home>
    {money.length > 0 && <section><div className="charts"><figure className="box full"><figcaption>Paid for each order</figcaption><ul className="best">{money.slice(0, 6).map(o => <li key={o.id} data-tip={`${code(o)}: ${rs(spent(o))} paid, ${rs(left(o))} left`}><span>{names(o)}</span><span className="paid-bar"><span className="line-bar"><i style={{ width: `${Math.max(0, spent(o)) / o.price! * 100}%` }} /></span><small>{rs(spent(o))} of {rs(o.price!)}</small></span></li>)}</ul></figure></div></section>}
    <section><h2>Agent details</h2><table className="money agents"><thead><tr><th>Agent</th><th className="n">Price</th><th className="n">Paid</th><th className="n">Still to pay</th><th className="n">Ready by</th><th>Step</th></tr></thead><tbody>{orders.map(o => { const t = todo(o); return <tr key={o.id}><td><a className="id" href={`/account/orders/${o.id}`}><Pic id={o.bots[0].id} /><span><b>{names(o)}</b><small>{code(o)}, {many(o.bots.length, "agent")}</small></span></a></td>
      <td className="n" data-l="Price">{o.price ? rs(o.price) : "No quote yet"}</td><td className="n" data-l="Paid">{rs(spent(o))}</td><td className="n" data-l="Still to pay">{rs(left(o))}</td><td className="n" data-l="Ready by">{o.stage === 7 ? "Done" : o.due_on && !o.closed_at ? day(o.due_on) : "Not set"}</td><td><span className={o.stage === 7 && !o.closed_at ? "ok" : ""}>{o.closed_at ? "Closed" : STAGES[o.stage]}</span>{t && <small className="hot">{t.short}</small>}</td></tr>; })}</tbody></table></section></>;
}
