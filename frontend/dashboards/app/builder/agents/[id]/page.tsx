import { notFound } from "next/navigation";
import { deleteAgent, pauseAgent, takeBack } from "../../actions";
import { AgentForm } from "../../client";
import { AppealBox, myAgents, myBuilder } from "../../parts";
import { RowButton } from "../../../forms";
import { Listing } from "../../../listing";
import { needSeller } from "@/lib/menu";
import { agentStatus } from "@/lib/builder";

export const metadata = { title: "Agent" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await needSeller(); const { id } = await params, b = await myBuilder(), a = b.open && (await myAgents()).find(x => String(x.id) === id); if (!a) notFound();
  const s = agentStatus(a), agent = String(a.id), locked = a.status === "sent" || a.status === "rejected";
  return <><a className="back" href="/builder">Back to my agents</a><div className="head"><div><h1>{a.draft.name || "New agent"}</h1><p className="sub">AG-{a.id}. {s.on}{s.next && `. ${s.next.replace(/\.$/, "")}`}.</p></div>
      <div className="btns">{a.is_live && !a.hidden && <RowButton action={pauseAgent} label={a.paused ? "Put back on sale" : "Pause"} ask={a.paused ? undefined : "Pause this agent? Clients cannot order it until you put it back."} values={{ agent, pause: a.paused ? "no" : "yes" }} />}
        {a.status === "sent" && <RowButton action={takeBack} label="Take back to change" values={{ agent }} />}{!a.sent_at && <RowButton action={deleteAgent} label="Delete" ask="Delete this draft? This cannot be undone." values={{ agent }} />}</div></div>
    {a.status === "changes" && <div className="note" role="status"><b>{a.appeal?.status === "opened" ? "Your appeal was accepted. Fix this and send it again" : "An admin asked for changes"}</b><br />{a.answer || "Read the comments next to each field."}</div>}
    {a.is_live && !locked && <div className="note">Buyers keep seeing the approved version until an admin approves your changes.</div>}
    {a.status === "rejected" && <AppealBox a={a.appeal} agent={a.id} />}
    {locked ? <section><Listing a={a.draft} by={b.name!} /></section> : <AgentForm key={a.status} a={a} />}</>;
}
