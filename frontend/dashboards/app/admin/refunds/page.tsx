import { adminPage } from "../parts";
import { Decide, Row } from "../refund";
import { rs } from "@/lib/orders";

export const metadata = { title: "Refunds" };
export default () => adminPage("refunds", ({ refunds }) => {
  const open = refunds.filter(r => r.status === "asked"), done = refunds.filter(r => r.status !== "asked"), limit = refunds[0]?.refund_limit;
  return <><h1>Refunds</h1><p className="sub">{limit ? `You decide refunds up to ${rs(limit)}. A super admin decides larger ones. ` : ""}Send the money back first, then record it here.</p>
    <section><h2>To decide</h2>{open.length ? <ul className="rows">{open.map(r => <Row key={r.id} r={r}><Decide r={r} /></Row>)}</ul> : <p className="empty">No refunds to decide.</p>}</section>
    {done.length > 0 && <section><h2>Decided</h2><ul className="rows">{done.map(r => <Row key={r.id} r={r}><span className={r.status === "returned" ? "ok" : "mute"}>{r.status === "returned" ? "Sent back" : "Declined"}</span></Row>)}</ul></section>}</>;
});
