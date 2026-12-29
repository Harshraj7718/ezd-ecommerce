import type { ReactNode } from "react";
import { Bento, Feature, Home, Meter } from "../home";
import { Months, Stack, lastMonths, many } from "../charts";
import { Pic } from "../account/parts";
import { agentStatus, type MyAgent, type Sale } from "@/lib/builder";
import { rs } from "@/lib/orders";

// Every agent is in exactly one group, so the three always add up to all agents.
const group = (a: MyAgent) => a.sold > 0 ? 0 : a.is_live ? 1 : 2;
const GROUPS = [["Sold", "At least one buyer has paid"], ["Not sold yet", "Live, waiting for the first sale"], ["Not live yet", "Drafts, in review or not accepted"]];
export function Overview({ agents, sales, side, children }: { agents: MyAgent[]; sales: Sale[]; side: ReactNode; children?: ReactNode }) {
  // The business name is shown only once the client has paid, so it marks a real sale.
  const paid = sales.filter(s => s.business !== null && s.price !== null && s.price > s.refunded), count = GROUPS.map((_, g) => agents.filter(a => group(a) === g).length), bars = lastMonths().map(m => { const mine = paid.filter(s => m.has(s.placed_at)), value = rs(mine.reduce((x, s) => x + s.price! - s.refunded, 0)); return { name: m.name, n: mine.length, label: String(mine.length), tip: `${m.full}: ${many(mine.length, "order")}, ${value}`, more: <span className="gone"> {value}</span> }; });
  const earned = agents.reduce((n, a) => n + a.earned, 0), best = agents.filter(a => a.sold > 0).sort((a, b) => b.sold - a.sold || b.earned - a.earned).slice(0, 5);
  const live = agents.filter(a => a.is_live).length;
  return <><Home side={side}><Bento first={<Feature title="Overview" label="Your share so far" value={rs(earned)} more={[["All agents", String(agents.length)], ["Agents sold", String(count[0])], ["Paid orders", String(paid.length)]]}><Months title="Paid orders each month" bars={bars} /></Feature>}>
      <Meter title="Agents on sale" done={["On sale", `${live} of ${agents.length}`]} left={["Not on sale", String(agents.length - live)]} part={live} whole={agents.length} /><div className="charts one"><Stack title="Your agents" groups={GROUPS} count={count} one="agent" /></div></Bento>{children}</Home>
    {best.length > 0 && <section><div className="charts"><figure className="box full"><figcaption>Best sellers, by paid orders</figcaption><ul className="best">{best.map(a => <li key={a.id} data-tip={`${a.draft.name}: ${many(a.sold, "order")}, your share ${rs(a.earned)}`}><span>{a.draft.name}</span><span className="bar-row"><i style={{ width: `${a.sold / best[0].sold * 100}%` }} /><b>{a.sold}</b></span></li>)}</ul></figure></div></section>}
    <section><h2>Agent details</h2><table className="money agents"><thead><tr><th>Agent</th><th className="n">Price</th><th className="n">Orders</th><th className="n">Paid orders</th><th className="n">Your share</th><th>Status</th></tr></thead><tbody>{agents.map(a => { const s = agentStatus(a); return <tr key={a.id}><td><a className="id" href={`/builder/agents/${a.id}`}><Pic id="ag-" /><span><b>{a.draft.name || "New agent"}</b><small>{a.draft.line || "Nothing written yet"}</small></span></a></td>
      <td className="n" data-l="Price">{a.draft.price ? rs(a.draft.price) : "Not set"}</td><td className="n" data-l="Orders">{a.orders}</td><td className="n" data-l="Paid orders">{a.sold}</td><td className="n" data-l="Your share">{rs(a.earned)}</td><td><span className={s.on === "Live" ? "ok" : ""}>{s.on}</span>{s.next && <small className={s.hot ? "hot" : ""}>{s.next}</small>}</td></tr>; })}</tbody></table></section></>;
}
