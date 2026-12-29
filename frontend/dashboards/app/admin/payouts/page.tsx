import { preparePayout } from "../actions";
import { adminPage } from "../parts";
import { Lines } from "../payout";
import { RowButton } from "../../forms";
import { day, rs } from "@/lib/orders";
import { canPrepare } from "@/lib/admin";

export const metadata = { title: "Payouts" };
export default () => adminPage("payouts", ({ builders, payouts, can }) => {
  const ready = builders.filter(b => b.owed > 0 && !payouts.some(y => y.status === "prepared" && y.builder_id === b.id)), wait = payouts.filter(y => y.status === "prepared"), done = payouts.filter(y => y.status !== "prepared");
  return <><h1>Payouts</h1><p className="sub">Check the orders and prepare the payout. A super admin sends the money and gives the final yes.</p>
    <section><h2>Ready to prepare</h2>{ready.length ? ready.map(b => <div className="box" key={b.id}><div className="head"><div><h2>{b.name}</h2><p className="sub">{b.bank_name}, account ending {b.bank_last}</p></div>{canPrepare(b, payouts) ? <RowButton action={preparePayout} label={`Prepare ${rs(b.owed)}`} main values={{ user: b.id, amount: String(b.owed) }} /> : b.blocked ? <span className="bad">Blocked. No payouts</span> : b.mine ? <span className="mute">Your own payout. Another admin prepares it</span> : <a className="btn" href={`/builders/${b.id}`}>Check bank details first</a>}</div>
      <table className="money"><thead><tr><th>Order</th><th className="n">Buyer paid</th><th className="n">Commission</th><th className="n">To pay</th></tr></thead><tbody>{b.lines.map(l => <tr key={l.order_id}><td>{can("orders") ? <a href={`/orders/${l.order_id}`}>EZ-{l.order_id}</a> : `EZ-${l.order_id}`} {l.agent}</td><td className="n" data-l="Buyer paid">{rs(l.price - l.refunded)}{l.refunded > 0 && <small>{rs(l.refunded)} sent back</small>}</td><td className="n" data-l="Commission">{rs(l.commission)}</td><td className="n" data-l="To pay">{l.amount < 0 ? "-" : ""}{rs(Math.abs(l.amount))}{l.before !== 0 && <small>{rs(l.before)} paid before</small>}</td></tr>)}</tbody></table></div>) : <p className="empty">Nothing is ready. An order is ready some days after the buyer has paid both halves and accepted the work. A super admin sets how many.</p>}</section>
    {wait.length > 0 && <section><h2>Waiting for a super admin</h2><ul className="rows">{wait.map(y => <li key={y.id}><span><b>{y.builder}</b><small>PO-{y.id}, prepared by {y.prepared_by}, {day(y.prepared_at)}</small><Lines list={y.lines} /></span><b>{rs(y.amount)}</b></li>)}</ul></section>}
    {done.length > 0 && <section><h2>Finished</h2><ul className="rows">{done.map(y => <li key={y.id}><span><b>{y.builder}</b><small>PO-{y.id}, {day(y.decided_at!)}, {y.decided_by}. {y.answer}</small><Lines list={y.lines} /></span><b>{rs(y.amount)}</b><span className={y.status === "paid" ? "ok" : "mute"}>{y.status === "paid" ? "Paid" : "Stopped"}</span></li>)}</ul></section>}</>;
});
