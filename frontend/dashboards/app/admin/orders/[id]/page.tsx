import { Mail } from "@/app/face";
import { notFound } from "next/navigation";
import { askFile, closeOrder, dropFileAsk, markReady, moveOrder, recordPayment, replyOrder, sendQuote, setTeam } from "../../actions";
import { adminPage } from "../../parts";
import { Write } from "../../../account/client";
import { Steps, Talk } from "../../../account/parts";
import { Form, RowButton } from "../../../forms";
import { STAGES, call, code, day, due, half, names, paid, rs, saidNo } from "@/lib/orders";
import { payReady } from "@/lib/pay";
import { canClose, needsFix, next, type TeamOrder } from "@/lib/admin";

const Id = ({ o }: { o: TeamOrder }) => <input type="hidden" name="order" value={o.id} />;

// The one job this order needs now
function Now({ o }: { o: TeamOrder }) {
  const d = due(o), move = (to: number, label: string) => <RowButton action={moveOrder} label={label} main={to > o.stage} values={{ order: String(o.id), from: String(o.stage), to: String(to) }} />;
  if (o.closed_at) return <div className="box"><h2>{o.said_no ? "The buyer said no to the quote" : "This order is closed"}</h2><p className="sub">{o.said_no ? saidNo(o) : o.close_reason}</p></div>;
  if (!o.accepted_at) return <div className="box hot-box"><h2>{o.stage === 0 ? "Write the quote" : o.change_asked_at ? "The buyer asked for a change" : "Quote sent"}</h2>
    <p className="sub">{o.stage === 0 ? "The buyer sees it in their dashboard at once." : o.change_asked_at ? "Read their message below, then send a new quote." : "Waiting for the buyer. You can still change it."}</p>
    <Form action={sendQuote} button={o.stage === 0 ? "Send quote" : "Send new quote"} className="short"><Id o={o} /><div className="pair"><label className="field"><span>Total price in rupees</span><input name="price" type="number" min={100} max={10000000} defaultValue={o.price ?? o.list_price ?? ""} required /></label><label className="field"><span>Days to deliver</span><input name="days" type="number" min={1} max={365} defaultValue={o.days ?? o.list_days ?? ""} required /></label></div>
      <label className="field"><span>What is included</span><textarea name="scope" rows={4} maxLength={1000} defaultValue={o.scope} required /></label></Form></div>;
  if (d) return <div className="box hot-box"><h2>Waiting for {rs(half(o, d))}</h2><p className="sub">{d === 1 ? "The buyer accepted the quote. Work starts when the first half arrives." : "The buyer accepted the work. Put it live when the second half arrives."} {payReady ? "They have a payment link, and online payments are recorded on their own. Use this form only for money that came another way." : "Tell them how to pay in a message, then record it here."}</p>
    <Form action={recordPayment} button="Record payment" className="short" ask={`Did ${rs(half(o, d))} really arrive? This cannot be undone.`}><Id o={o} /><input type="hidden" name="half" value={d} /><label className="field"><span>How was it paid?</span><input name="method" maxLength={80} placeholder="UPI, bank transfer or cash, with the reference number" required /></label></Form></div>;
  if (o.stage === 7) return <div className="box"><h2>This order is live</h2><p className="sub">{o.live_at && `Since ${day(o.live_at)}.`} Both halves are paid.</p></div>;
  if (o.work_accepted_at) return <div className="box hot-box"><h2>Put it live</h2><p className="sub">The buyer accepted the work and paid both halves.</p><div className="acts">{move(7, "Mark as live")}</div></div>;
  if (o.ready_at) return <div className="box"><h2>The buyer is testing it</h2><p className="sub">Since {day(o.ready_at)}. They accept it or ask for a change.</p>{o.test_url && <p className="sub"><a href={o.test_url} target="_blank" rel="noopener noreferrer">Open the test</a></p>}</div>;
  if (o.stage === 6) return <div className="box hot-box"><h2>{needsFix(o) ? "The buyer asked for a change" : "Test it, then hand it over"}</h2><p className="sub">{needsFix(o) ? "Read their message below, fix it, then tell them it is ready again." : "When your own tests pass, let the buyer try it."}</p>
    <Form action={markReady} button="Tell the buyer it is ready" className="short"><Id o={o} /><label className="field"><span>Test link (optional)</span><input name="url" type="url" pattern="https://.*" defaultValue={o.test_url ?? ""} maxLength={500} placeholder="https://" /></label></Form><div className="acts">{move(5, `Back to ${STAGES[5]}`)}</div></div>;
  return <div className="box hot-box"><h2>{STAGES[o.stage]} is in progress</h2><p className="sub">Move it when this step is done. The buyer sees the new step at once.</p><div className="acts">{move(o.stage + 1, `Move to ${STAGES[o.stage + 1]}`)}{o.stage > 2 && move(o.stage - 1, `Back to ${STAGES[o.stage - 1]}`)}</div></div>;
}

export const metadata = { title: "Order" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return adminPage("orders", async ({ orders }) => {
    const o = orders.find(x => String(x.id) === id); if (!o) notFound();
    const talk = await call<Parameters<typeof Talk>[0]["list"]>("team_order_messages", { p_order: o.id });
    return <><a className="back" href="/orders">Back to orders</a><h1>{names(o)}</h1><p className="sub">{code(o)} for <a href={`/clients/${o.business_id}`}>{o.business}</a>, ordered {day(o.placed_at)}. {next(o)}.</p><Steps o={o} />
      <div className="split"><div><Now o={o} /><section><h2>Messages with the buyer</h2><Talk list={talk} team />{!o.closed_at && <Write action={replyOrder} id={o.id} name="order" label="Write to the buyer" />}</section></div>
        <aside><div className="box"><h2>Order details</h2><dl><dt>Agent buyer</dt><dd>{o.client ?? "Closed account"}</dd>{o.email && <><dt>Email</dt><dd><Mail at={o.email} /></dd></>}{o.builder && <><dt>Agent seller</dt><dd>{o.builder}</dd><dt>Our commission</dt><dd>{o.commission}%</dd></>}<dt>Monthly support</dt><dd>{o.wants_support ? "Asked for" : "Not asked for"}</dd>{o.price && <><dt>Price</dt><dd>{rs(o.price)}</dd>{([1, 2] as const).map(n => <span className="contents" key={n}><dt>{n === 1 ? "First half" : "Second half"}</dt><dd>{rs(half(o, n))}, {paid(o, n) ? `paid ${day(paid(o, n)!.paid_at)}` : "not paid"}</dd></span>)}</>}</dl>
            {o.note && <><h3>Buyer's note</h3><p className="sub">{o.note}</p></>}{o.scope && o.accepted_at && <><h3>What is included</h3><p className="sub">{o.scope}</p></>}</div>
          {!o.closed_at && <div className="box"><h2>Team and date</h2><Form action={setTeam} button="Save"><Id o={o} /><label className="field"><span>Who builds it</span><input name="team" defaultValue={o.team} maxLength={80} placeholder="Zariva AI, team A" /></label><label className="field"><span>Ready by</span><input name="due" type="date" defaultValue={o.due_on ?? ""} /></label></Form></div>}
          <div className="box"><h2>Files</h2>{o.files.length > 0 && <ul className="mini">{o.files.map(f => <li key={f.id}>{f.uploaded_at ? <><a href={`/files/${f.id}`}>{f.file_name}</a><small>{f.asked ? f.label : "Sent by the buyer"}</small></> : <>{f.label}<small>Not sent yet</small>{!o.closed_at && <RowButton action={dropFileAsk} label="Not needed" values={{ order: String(o.id), file: f.id }} />}</>}</li>)}</ul>}
            {!o.closed_at && <Form action={askFile} button="Ask for this file"><Id o={o} /><label className="field"><span>File you need</span><input name="label" maxLength={80} placeholder="Menu, product list or logo" required /></label></Form>}</div>
          {canClose(o) && <details className="box"><summary>Close this order</summary><Form action={closeOrder} button="Close order" ask={`Close ${code(o)}? The buyer sees your reason. This cannot be undone.`}><Id o={o} /><label className="field"><span>Reason for the buyer</span><textarea name="reason" rows={2} maxLength={300} required /></label></Form></details>}</aside></div></>;
  });
}
