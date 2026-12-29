import { notFound } from "next/navigation";
import { checkBank } from "../../actions";
import { CheckBuilder } from "../../check";
import { adminPage } from "../../parts";
import { RowButton } from "../../../forms";
import { WorkFiles, WorkLinks } from "../../../parts";
import { day } from "@/lib/orders";
import { bankCode, countryName, paperName } from "@/lib/identity";

const Long = ({ title, text }: { title: string; text: string }) => <section><h2>{title}</h2><p className="sub" style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{text}</p></section>;
export const metadata = { title: "Agent seller" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return adminPage("builders", ({ builders, agents }) => {
    const b = builders.find(x => x.id === id); if (!b) notFound(); const own = agents.filter(a => a.builder_id === b.id && a.live);
    return <><a className="back" href="/builders">Back to sellers</a><h1>{b.name}</h1><p className="sub">{b.person}, {b.email}. Applied {day(b.sent_at)}.{b.status === "rejected" && ` Not accepted: ${b.answer}`}</p><div className="split"><div>
      {b.blocked && <div className="note" role="alert"><b className="bad">This account is blocked.</b> Payouts and approvals wait until a super admin unblocks it.</div>}{b.same_id && <div className="note" role="alert"><b className="bad">Another account uses the same identity paper.</b> Check both before you approve.</div>}{b.paper_changed && <div className="note" role="alert"><b className="bad">The identity paper changed after it was sent.</b> {b.status === "sent" ? "You cannot approve it like this. Ask for changes, so they send it again." : "Open it and compare the name and number again."}</div>}<Long title="What they build" text={b.about} />{(b.portfolio || b.github || b.linkedin || b.files.length > 0) && <section><h2>Portfolio</h2>{[b.portfolio, b.github, b.linkedin].filter(Boolean).map(l => <p className="long mute" key={l}>{l}</p>)}<div className="acts"><WorkLinks b={b} /></div>{b.files.length > 0 && <><h3>Files</h3><p className="sub">These come from the seller. Open only what you expected to get.</p><WorkFiles files={b.files} user={b.id} /></>}</section>}{b.past_work && <Long title="Past work" text={b.past_work} />}
      {b.status === "sent" && <section><h2>Your answer</h2>{b.mine ? <p className="sub">This is your own application. Another admin has to check it.</p> : <CheckBuilder user={b.id} ready={b.has_paper} />}</section>}
      {b.status === "approved" && <section><h2>Agents on EzyDhandha</h2>{own.length ? <ul className="rows">{own.map(a => <li key={a.id}><a className="order" href={`/agents/${a.id}`}><span><b>{a.live!.name}</b></span><span>AG-{a.id}</span></a></li>)}</ul> : <p className="empty">None yet.</p>}</section>}</div>
      <aside><div className="box"><h2>Identity</h2><dl><dt>Country</dt><dd>{countryName(b.country)}</dd><dt>Full name</dt><dd>{b.legal_name}</dd><dt>{paperName(b.country, b.id_kind)}</dt><dd>{b.id_number}</dd></dl>{b.has_paper ? <p className="sub"><a href={`/papers/${b.id}`}>Download the paper</a></p> : <p className="bad">Paper missing</p>}</div>
        <div className="box"><h2>Bank account</h2><dl><dt>Name</dt><dd>{b.bank_name}</dd><dt>Number ends in</dt><dd>{b.bank_last}</dd><dt>{bankCode(b.country)}</dt><dd>{b.bank_code}</dd></dl>
          {b.status === "approved" && !b.bank_ok && <><p className="sub">These details are new. Call or write to the seller to make sure they changed them.</p>{!b.mine && <RowButton action={checkBank} label="Details are right" main ask="Did the seller confirm this change? Payouts will go to this account." values={{ user: b.id, last: b.bank_last + b.bank_code }} />}</>}</div></aside></div></>;
  });
}
