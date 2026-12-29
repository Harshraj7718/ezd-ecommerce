import { payPayout, stopPayout } from "./actions";
import { Form } from "../forms";
import { day, rs } from "@/lib/orders";
import type { Payout } from "@/lib/admin";

export const Lines = ({ list }: { list: Payout["lines"] }) => <small>{list.map(l => `EZ-${l.order_id} ${l.amount < 0 ? "-" : ""}${rs(Math.abs(l.amount))}`).join(", ")}</small>;
const Id = ({ y }: { y: Payout }) => <input type="hidden" name="payout" value={y.id} />;
export const PayoutToDecide = ({ y }: { y: Payout }) => <li><span><b>{y.builder}</b><small>PO-{y.id}, prepared by {y.prepared_by ?? "a closed account"} on {day(y.prepared_at)}</small><Lines list={y.lines} /><small>{y.bank_name}, account {y.bank_account}, IFSC or SWIFT code {y.bank_code}</small></span><b>{rs(y.amount)}</b>
  {y.can_decide ? <div className="decide"><details><summary className="btn">Money sent</summary><Form action={payPayout} button="Record payout" ask={`Did you send ${rs(y.amount)} to ${y.builder}? This cannot be undone.`}><Id y={y} /><label className="field"><span>Bank reference number</span><input name="text" maxLength={200} required /></label></Form></details>
    <details><summary className="btn">Say no</summary><Form action={stopPayout} button="Stop this payout"><Id y={y} /><label className="field"><span>Why?</span><input name="text" maxLength={200} required /></label></Form></details></div> : <span className="mute">Another super admin has to approve it</span>}</li>;
