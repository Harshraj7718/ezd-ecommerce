import { call } from "@/lib/orders";
import { appeal } from "./actions";
import { Form } from "../forms";
import { day } from "@/lib/orders";
import type { Appeal, MyAgent, MyBuilder } from "@/lib/builder";

export const myBuilder = () => call<MyBuilder>("my_builder");
export const myAgents = () => call<MyAgent[]>("my_agents");
// Shown after a no. A builder can ask a super admin to look again, once.
export const AppealBox = ({ a, agent }: { a: Appeal | null; agent?: number }) => a ? <section className="form"><h2>{a.status === "sent" ? "A super admin is looking at it again" : "The answer stays no"}</h2><p className="sub">{a.status === "sent" ? `You asked on ${day(a.sent_at)}. The answer shows up here.` : a.status === "declined" ? a.answer : "You already asked once, so this is final."}</p></section>
  : <section className="form"><h2>Do you think this is wrong?</h2><p className="sub">You can ask a super admin to look again. You can do this once.</p><Form action={appeal} button="Ask to look again" className="short">{agent && <input type="hidden" name="agent" value={agent} />}<label className="field"><span>Why should we look again?</span><textarea name="text" rows={4} maxLength={1000} required /></label></Form></section>;
