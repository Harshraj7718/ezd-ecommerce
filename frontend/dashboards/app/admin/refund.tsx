import { declineRefund, returnRefund } from "./actions";
import { Form } from "../forms";
import { day, rs } from "@/lib/orders";
import type { RefundRow } from "@/lib/admin";

// link is off for the super admin, who has no order pages on their address
export const Row = ({ r, children, link = true }: { r: RefundRow; link?: boolean; children?: React.ReactNode }) => <li><span><b>{r.business}</b><small>{r.half === 1 ? "First half" : "Second half"} of {link ? <a href={`/orders/${r.order_id}`}>EZ-{r.order_id}</a> : <>EZ-{r.order_id}</>}, paid {rs(r.paid)}. Asked {day(r.asked_at)}</small><small>&ldquo;{r.why}&rdquo;</small>{r.decided_at && <small>{r.decided_by ?? "Closed account"}, {day(r.decided_at)}: {r.answer}</small>}</span><b>{rs(r.amount)}</b>{children}</li>;
export const Decide = ({ r }: { r: RefundRow }) => r.can_decide ? <div className="decide"><details><summary className="btn">Money sent back</summary><Form action={returnRefund} button="Record the refund" ask={`Did you send ${rs(r.amount)} back? This cannot be undone.`}><input type="hidden" name="refund" value={r.id} /><label className="field"><span>Note for the buyer</span><input name="answer" maxLength={500} placeholder="Sent by UPI, reference number" required /></label></Form></details>
        <details><summary className="btn">Say no</summary><Form action={declineRefund} button="Decline the refund"><input type="hidden" name="refund" value={r.id} /><label className="field"><span>Reason for the buyer</span><input name="answer" maxLength={500} required /></label></Form></details></div> : <span className="mute">A super admin decides</span>;
