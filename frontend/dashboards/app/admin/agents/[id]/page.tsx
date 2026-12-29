import { notFound } from "next/navigation";
import { CheckAgent } from "../../check";
import { adminPage } from "../../parts";
import { Listing } from "../../../listing";
import { FIELDS, type Key } from "@/lib/builder";
import { day } from "@/lib/orders";

const label = (k: string) => FIELDS.find(f => f.key === (k as Key))?.label ?? k;
export const metadata = { title: "Agent" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return adminPage("builders", ({ agents }) => {
    const a = agents.find(x => String(x.id) === id); if (!a) notFound(); const c = a.draft ?? a.live;
    return <><a className="back" href="/builders">Back to sellers</a><h1>{c?.name ?? `AG-${a.id}`}</h1><p className="sub">AG-{a.id} from {a.by}. {a.status === "sent" ? `${a.live ? "Update" : "New agent"}, sent ${day(a.sent_at)}. ${a.live ? "Old text is crossed out. The live version stays until you approve." : ""}` : a.status === "changes" ? "Waiting for the seller." : a.status === "rejected" ? "Not accepted." : a.live ? "Live." : "The seller took it back."}</p>
      <section>{a.status === "sent" && a.draft && !a.mine ? <CheckAgent id={a.id} version={a.version} draft={a.draft} live={a.live} /> : c ? <>{a.mine && a.status === "sent" && <div className="note">This is your own agent. Another admin has to check it.</div>}<Listing a={c} by={a.by} /></> : <p className="empty">Nothing to show until the seller sends it again.</p>}</section>
      {a.reviews.length > 0 && <section><h2>Earlier answers</h2><ul className="rows">{a.reviews.map(r => <li key={r.version}><span><b>{r.decision === "approve" ? "Approved" : r.decision === "changes" ? "Sent back" : "Not accepted"}</b><small>{r.by ?? "Closed account"}, {day(r.at)}</small>{r.answer && <small>{r.answer}</small>}{Object.entries(r.comments).map(([k, v]) => <small key={k}>{label(k)}: {v}</small>)}</span></li>)}</ul></section>}</>;
  });
}
