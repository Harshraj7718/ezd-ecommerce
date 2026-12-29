import { ownerPage } from "../parts";
import { PayoutToDecide } from "../../admin/payout";
import { Decide, Row } from "../../admin/refund";
import { day, rs } from "@/lib/orders";

export const metadata = { title: "Money" };
export default () => ownerPage("money", ({ toPay, large, payouts }) => {
  const done = payouts.filter(y => y.status !== "prepared").slice(0, 30);
  return <><h1>Money</h1><p className="sub">Send the money from your bank first, then record it here.</p>
    <section><h2>Payouts to approve</h2>{toPay.length ? <ul className="rows">{toPay.map(y => <PayoutToDecide key={y.id} y={y} />)}</ul> : <p className="empty">No payouts to approve.</p>}</section>
    <section><h2>Large refunds to decide</h2>{large.length ? <ul className="rows">{large.map(r => <Row key={r.id} r={r} link={false}><Decide r={r} /></Row>)}</ul> : <p className="empty">No large refunds.</p>}</section>
    {done.length > 0 && <section><h2>Last payouts</h2><ul className="rows">{done.map(y => <li key={y.id}><span><b>{y.builder}</b><small>PO-{y.id}, {day(y.decided_at!)}, {y.decided_by}. {y.answer}</small></span><b>{rs(y.amount)}</b><span className={y.status === "paid" ? "ok" : "mute"}>{y.status === "paid" ? "Paid" : "Stopped"}</span></li>)}</ul></section>}</>;
});
