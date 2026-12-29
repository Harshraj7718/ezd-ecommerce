import { askRefund } from "../actions";
import { Form } from "../../forms";
import { PayLink } from "../parts";
import { needBuyer } from "@/lib/menu";
import { settleMine } from "@/lib/pay";
import { CAUSES, code, day, due, half, myOrders, names, rs } from "@/lib/orders";

export const metadata = { title: "Payments" };
export default async function Page() {
  await needBuyer(); await settleMine();
  const orders = await myOrders(), open = orders.filter(due), paid = orders.flatMap(o => o.payments.map(p => ({ o, p }))).sort((a, b) => b.p.paid_at.localeCompare(a.p.paid_at)), word = (n: number) => n === 1 ? "First half" : "Second half";
  return <><h1>Payments</h1><p className="sub">Half to start, half when you accept the work. <a href="/company/payments">Read the payment policy</a></p>
    <section><h2>To pay</h2>{open.length ? <ul className="rows">{open.map(o => <li key={o.id}><span><b>{names(o)}</b><small>{word(due(o)!)}, {code(o)}</small></span><b>{rs(half(o, due(o)!))}</b><a className="btn" href={`/account/orders/${o.id}`}>Open the order</a><PayLink o={o} /></li>)}</ul> : <p className="empty">You have nothing to pay today.</p>}</section>
    <section><h2>Paid</h2>{paid.length ? <ul className="rows">{paid.map(({ o, p }) => { const left = p.amount - p.refunds.filter(r => r.status === "returned").reduce((n, r) => n + r.amount, 0), waiting = p.refunds.some(r => r.status === "asked");
      return <li key={p.id}><span><b>{names(o)}</b><small>{word(p.half)}, {code(o)}, {day(p.paid_at)}</small>{p.refunds.map(r => <small key={r.id}>{r.status === "asked" ? `You asked for ${rs(r.amount)} back. We are looking at it.` : r.status === "returned" ? `${rs(r.amount)} sent back. ${r.answer}` : `Refund of ${rs(r.amount)} not given. ${r.answer}`}</small>)}</span><b>{rs(p.amount)}</b><a className="btn" href={`/account/payments/${p.id}`}>Get receipt</a>
        {left > 0 && !waiting && <details className="more"><summary>Ask for a refund</summary><Form action={askRefund} button="Send request" className="short"><input type="hidden" name="payment" value={p.id} /><label className="field"><span>Amount in rupees, up to {rs(left)}</span><input name="amount" type="number" min={1} max={left} defaultValue={left} required /></label><label className="field"><span>Reason</span><select name="cause" defaultValue="" required><option value="" disabled>Choose the reason</option>{CAUSES.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label><label className="field"><span>Tell us more</span><textarea name="why" rows={2} maxLength={500} required /></label></Form></details>}</li>; })}</ul> : <p className="empty">Your payments and receipts will be listed here.</p>}</section></>;
}
