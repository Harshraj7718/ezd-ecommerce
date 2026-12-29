import { notFound } from "next/navigation";
import { acceptQuote, acceptWork, askChange, declineQuote, writeToTeam } from "../../actions";
import { Answer, FileButton, Write } from "../../client";
import { Form } from "../../../forms";
import { PayBox, Steps, Talk } from "../../parts";
import { needBuyer } from "@/lib/menu";
import { settleMine } from "@/lib/pay";
import { NO_CAUSES, call, code, day, due, half, myOrders, names, paid, rs, saidNo, status, todo, type Order } from "@/lib/orders";

// Saying no closes the order. The reason goes to the team.
const SayNo = ({ o }: { o: Order }) => <details><summary className="btn">No, thank you</summary><Form action={declineQuote} button="Say no and close the order" className="short"><input type="hidden" name="order" value={o.id} /><input type="hidden" name="price" value={o.price!} />
  <label className="field"><span>Why not?</span><select name="cause" defaultValue="" required><option value="" disabled>Choose the reason</option>{NO_CAUSES.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
  <label className="field"><span>Tell us more (optional)</span><textarea name="text" rows={2} maxLength={300} /></label><p className="sub">You can order again at any time.</p></Form></details>;

export const metadata = { title: "Your order" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string; razorpay_payment_link_reference_id?: string }> }) {
  await needBuyer(); await settleMine();
  const { id } = await params, { sent, razorpay_payment_link_reference_id: ref } = await searchParams, o = (await myOrders()).find(x => String(x.id) === id); if (!o) notFound();
  const messages = await call<Parameters<typeof Talk>[0]["list"]>("my_order_messages", { p_order: o.id }), d = due(o), t = todo(o);
  const back = typeof ref === "string" && ref.startsWith(`EZ-${o.id}-`) ? ref.startsWith(`EZ-${o.id}-1-`) ? 1 : 2 : null;
  const money = (n: 1 | 2) => { const p = paid(o, n); return p ? `Paid ${day(p.paid_at)}` : `${rs(half(o, n))}, ${d === n ? "due now" : n === 1 ? "after you accept" : "when you accept the work"}`; };
  return <><a className="back" href="/account/orders">Back to my orders</a><div className="head"><div><h1>{names(o)}</h1><p className="sub">{code(o)}, ordered {day(o.placed_at)}. {t ? t.short : status(o)}.</p></div></div>
    {sent && o.stage === 0 && <p className="note" role="status">Your order is with us. We will send the price and date here.</p>}
    {/* Razorpay sends the person back here. Whether it is paid comes from Razorpay itself, not from this address. */}
    {back && (paid(o, back) ? <p className="note" role="status">Payment received. Thank you.</p> : due(o) === back && <p className="note" role="status">This payment has not reached us yet. If you just paid, reload this page in a minute and do not pay again.</p>)}
    <Steps o={o} />
    <div className="split"><div>
      {o.closed_at && <div className="box"><h2>{o.said_no ? "You said no to this quote" : "This order is closed"}</h2><p className="sub">{o.said_no ? saidNo(o) : o.close_reason}</p>{o.said_no && <div className="acts"><a className="btn main" href="/bots/">Look at other agents</a></div>}</div>}
      {!o.closed_at && o.stage === 1 && !o.accepted_at && <div className="box hot-box"><h2>Your quote</h2><p className="sub">{o.scope}</p><dl><dt>Ready in</dt><dd>{o.days} days</dd><dt>Pay to start</dt><dd>{rs(half(o, 1))}</dd><dt>Pay after you accept the work</dt><dd>{rs(half(o, 2))}</dd><dt className="sum">Total</dt><dd className="sum">{rs(o.price!)}</dd></dl>
        {o.change_asked_at ? <><p className="sub">You asked for a change on {day(o.change_asked_at)}. We will send a new quote.</p><div className="acts answer"><SayNo o={o} /></div></> : <Answer order={o.id} price={o.price!} accept={acceptQuote} change={askChange} yes="Accept quote" no={<SayNo o={o} />} />}</div>}
      {o.ready_at && !o.work_accepted_at && <div className="box hot-box"><h2>Try your bot</h2><p className="sub">Send it a few messages, the way a real customer would.</p>
        <Answer order={o.id} accept={acceptWork} change={askChange} yes="Accept the work">{o.test_url && <a className="btn" href={o.test_url} target="_blank" rel="noopener noreferrer">Open the test</a>}</Answer></div>}
      <PayBox o={o} />
      <section><h2>Messages</h2><Talk list={messages} />{!o.closed_at && <Write action={writeToTeam} id={o.id} name="order" label="Write to the team" />}</section></div>
    <aside><div className="box"><h2>Order details</h2><dl><dt>Team</dt><dd>{o.team || "Not chosen yet"}</dd>{o.price && <><dt>Price</dt><dd>{rs(o.price)}</dd>{!o.said_no && <><dt>First half</dt><dd>{money(1)}</dd><dt>Second half</dt><dd>{money(2)}</dd></>}</>}{o.due_on && <><dt>Ready by</dt><dd>{day(o.due_on)}</dd></>}<dt>Monthly support</dt><dd>{o.wants_support ? "Asked for" : "Not asked for"}</dd></dl>{o.note && <><h3>Your note</h3><p className="sub">{o.note}</p></>}</div>
      <div className="box"><h2>Files</h2>{o.files.length > 0 && <ul className="mini">{o.files.map(f => <li key={f.id}>{f.uploaded_at ? <a href={`/account/files/${f.id}`}>{f.file_name}</a> : <span className="hot">{f.label}, needed</span>}</li>)}</ul>}
        {!o.closed_at && <FileButton order={o.id} file={null} label="Add a file" name={code(o)} />}</div></aside></div></>;
}
