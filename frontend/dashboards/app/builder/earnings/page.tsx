import { notFound } from "next/navigation";
import { myBuilder } from "../parts";
import { needSeller } from "@/lib/menu";
import type { Sale } from "@/lib/builder";
import { STAGES, call, day, rs } from "@/lib/orders";

type Paid = { id: number; amount: number; status: "prepared" | "paid"; prepared_at: string; decided_at: string | null; reference: string | null; bank_last: string; lines: { order_id: number; amount: number }[] };
const minus = (n: number) => n < 0 ? `-${rs(-n)}` : rs(n);
function state(s: Sale): string {
  if (s.closed) return "Closed";
  if (s.on_hold) return "Waiting for a refund answer";
  if (s.ready_on && s.share !== null) return s.share === s.paid_out ? "Paid" : s.share === s.listed ? "In the next payout" : s.owed < 0 ? `${rs(-s.owed)} comes off the next payout` : s.owed > 0 ? "Ready for the next payout" : `Ready on ${day(s.ready_on)}`;
  return STAGES[s.stage];
}
export const metadata = { title: "Earnings" };
export default async function Page() {
  await needSeller(); const b = await myBuilder(); if (!b.open) notFound();
  const { sales, payouts } = await call<{ sales: Sale[]; payouts: Paid[] }>("my_earnings"), won = sales.filter(s => s.ready_on), sum = (f: (s: Sale) => number) => won.reduce((n, s) => n + f(s), 0);
  const paid = sum(s => s.paid_out), numbers: [string, number][] = [["Sales after refunds", sum(s => s.price! - s.refunded)], ["Our commission", sum(s => s.commission!)], ["Waiting to be paid", sum(s => s.share!) - paid], ["Paid to you", paid]];
  return <><h1>Earnings</h1><p className="sub">An order counts once the buyer has paid both halves and accepted the work. For new orders your share is ready {b.payout_days} days later. Older orders keep the rules they started with.</p><div className="cost">{numbers.map(([name, n]) => <div key={name}><span>{name}</span><b>{minus(n)}</b></div>)}</div>
    {!b.bank_ok && <div className="note">Your new bank details are being checked. Payouts wait until then.</div>}
    <section><h2>Orders</h2>{sales.length ? <table className="money"><thead><tr><th>Order</th><th className="n">Price</th><th className="n">Commission</th><th className="n">Your share</th><th>Status</th></tr></thead><tbody>{sales.map(s => <tr key={s.order_id}><td>{s.agent}<small>EZ-{s.order_id}, {day(s.placed_at)}{s.business && `, ${s.business}`}</small></td>
        <td className="n" data-l="Price">{s.price ? rs(s.price) : "Not quoted"}{s.refunded > 0 && <small>{rs(s.refunded)} sent back</small>}</td><td className="n" data-l="Commission">{s.commission !== null ? `${rs(s.commission)} (${s.rate}%)` : `${s.rate}%`}</td><td className="n" data-l="Your share">{s.share !== null ? rs(s.share) : ""}</td><td>{state(s)}</td></tr>)}</tbody></table>
      : <p className="empty">No orders for your agents yet.</p>}</section>
    <section><h2>Payouts</h2>{payouts.length ? <ul className="rows">{payouts.map(y => <li key={y.id}><span><b>PO-{y.id}</b><small>{y.lines.map(l => `EZ-${l.order_id} ${minus(l.amount)}`).join(", ")}</small><small>{y.status === "paid" ? `Paid ${day(y.decided_at!)} to the account ending ${y.bank_last}. Reference ${y.reference}` : "Being prepared"}</small></span><b>{rs(y.amount)}</b></li>)}</ul> : <p className="empty">No payouts yet.</p>}</section>
    <p className="sub">These amounts are before GST and any tax deducted.</p></>;
}
