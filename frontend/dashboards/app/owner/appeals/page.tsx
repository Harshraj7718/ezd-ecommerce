import { ownerPage, type AppealRow } from "../parts";
import { decideAppeal } from "../../actions";
import { Form } from "../../forms";
import { Listing } from "../../listing";
import { WorkFiles, WorkLinks } from "../../parts";
import { FIELDS } from "@/lib/builder";
import { day } from "@/lib/orders";

const about = (a: AppealRow) => a.agent_id ? `${a.agent}, AG-${a.agent_id}` : "The application to become a seller";
const Answer = ({ a, yes }: { a: AppealRow; yes: boolean }) => <details><summary className="btn">{yes ? "Let them try again" : "Keep the no"}</summary><Form action={decideAppeal} button={yes ? "Open it again" : "Send the final no"} className="short" ask={yes ? undefined : "This is final. The seller cannot ask again. Go on?"}><input type="hidden" name="appeal" value={a.id} /><input type="hidden" name="yes" value={yes ? "yes" : "no"} />
  <label className="field"><span>{yes ? "What should they fix?" : "Reason for the seller"}</span><textarea name="text" rows={3} maxLength={500} required /></label></Form></details>;
export const metadata = { title: "Appeals" };
export default () => ownerPage("appeals", ({ open, appeals }) => {
  const done = appeals.filter(a => a.status !== "sent");
  return <><h1>Appeals</h1><p className="sub">A seller can ask once. Yes does not approve anything. They fix it, send it again and an admin checks it as usual.</p>
    <section><h2>To decide</h2>{open.length ? open.map(a => <article className="box appeal" key={a.id}><h2>{a.builder}</h2><p className="sub">{about(a)}. Asked {day(a.sent_at)} by {a.person}, {a.email}</p><blockquote className="quote">{a.body}</blockquote>
      <h3>Why it was turned down</h3><p className="long">{a.no_by ?? "A closed account"}: {a.no_why}</p>{FIELDS.map(f => a.comments?.[f.key] && <p className="long" key={f.key}>{f.label}: {a.comments[f.key]}</p>)}
      <details><summary>{a.listing ? "See the agent" : "See the application"}</summary>{a.listing ? <Listing a={a.listing} by={a.builder} /> : <><h3>What they build</h3><p className="long">{a.about}</p>{(a.portfolio || a.github || a.linkedin) && <div className="acts"><WorkLinks b={a} /></div>}{a.files?.length ? <><h3>Files</h3><WorkFiles files={a.files} user={a.builder_id!} /></> : null}{a.past_work && <><h3>Past work</h3><p className="long">{a.past_work}</p></>}</>}</details>
      {a.can_decide ? <div className="acts"><Answer a={a} yes /><Answer a={a} yes={false} /></div> : <p className="mute">You gave the first answer, or this is your own. Another super admin has to decide it.</p>}</article>) : <p className="empty">No appeals to decide.</p>}</section>
    {done.length > 0 && <section><h2>Decided</h2><ul className="rows">{done.map(a => <li key={a.id}><span><b>{a.builder}</b><small>{about(a)}</small><small>{a.decided_by ?? "Closed account"}, {day(a.decided_at!)}: {a.answer}</small></span><span className={a.status === "opened" ? "ok" : "mute"}>{a.status === "opened" ? "Opened again" : "Stays no"}</span></li>)}</ul></section>}</>;
});
