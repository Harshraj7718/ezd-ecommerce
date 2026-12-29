import { payHalf } from "./actions";
import { RowButton } from "../forms";
import { when } from "../parts";
import { payReady, payTest } from "@/lib/pay";
import { STAGES, code, day, due, half, names, rs, status, todo, type Order } from "@/lib/orders";

// Agents from sellers, and those added in the admin shop, have no photo yet, so they get a small drawn sign.
export const Pic = ({ id }: { id: string }) => /^(ag|ez)-/.test(id) ? <span className="pic sign"><svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14v11H5zM12 8V4M9 13v2M15 13v2M2 12v4M22 12v4" /></svg></span> : <img className="pic" src={`/assets/img/cards/${id}.jpg`} alt="" width={54} height={54} />;

// The short line in lists: how far the order has come
const Track = ({ o }: { o: Order }) => <span className="track" role="img" aria-label={`Step ${o.stage + 1} of 8: ${STAGES[o.stage]}`}>{STAGES.map((s, i) => <i key={s} className={i <= o.stage ? "on" : ""} />)}</span>;

export const OrderRow = ({ o }: { o: Order }) => { const t = todo(o); return <li><a className="order" href={`/account/orders/${o.id}`}>
  <span className="id"><Pic id={o.bots[0].id} /><span><b>{names(o)}</b><small>{code(o)}, ordered {day(o.placed_at)}</small></span></span><Track o={o} />
  <span><b>{STAGES[o.stage]}</b><small className={t ? "hot" : ""}>{t ? t.short : status(o)}</small></span></a></li>; };

export const Steps = ({ o }: { o: Order }) => <ol className="steps" aria-label="Order steps">{STAGES.map((s, i) => { const past = i < o.stage || o.stage === 7;
  return <li key={s} className={past ? "past" : i === o.stage ? "now" : ""} aria-current={i === o.stage ? "step" : undefined}><i>{past && <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>}</i>{s}</li>; })}</ol>;

// The payment link for the half that is due now
export const PayBox = ({ o }: { o: Order }) => { const d = due(o); return d && <div className="box hot-box"><h2>{d === 1 ? "Pay the first half to start" : "Pay the second half to go live"}</h2>
  <p className="sub">{d === 1 ? "You accepted the quote. Work starts when this arrives." : "You tried the agent and accepted the work. This is the last payment."}</p><p className="pay-sum">{rs(half(o, d))}</p>
  <PayLink o={o} /></div>; };
export const PayLink = ({ o }: { o: Order }) => payReady ? <div className="pay"><RowButton action={payHalf} label={`Pay ${rs(half(o, due(o)!))}`} main values={{ order: String(o.id) }} /><small>Opens the secure Razorpay page.{payTest && " Test mode: no real money moves."} <a href="/company/payments">Payment policy</a></small></div>
  : <p className="sub">Online payment is not open yet. The team will write to you in the order with how to pay.</p>;

type Message = { id: number; body: string; at: string; from_team: boolean; author: string };
// team turns the sides around, so your own messages are always on the right
export const Talk = ({ list, team = false }: { list: Message[]; team?: boolean }) => list.length ? <ul className="talk">{list.map(m => <li key={m.id} className={m.from_team === team ? "me" : ""}><p>{m.body}</p><small>{m.author}, {when(m.at)}</small></li>)}</ul> : <p className="empty">No messages yet.</p>;
