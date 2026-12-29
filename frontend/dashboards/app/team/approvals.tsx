import type { ReactNode } from "react";
import { Tag, projects, teamPage, tickets } from "./shell";
import { approveProject, approveWork, returnProject, returnWork } from "./actions";
import { Form, RowButton } from "../forms";
import { call } from "@/lib/orders";
import { clock, type Project, type Work, type WorkPage } from "@/lib/workspace";

export const Proofs = ({ list }: { list: { id: string; name: string }[] }) => list.length > 0 && <div className="proofs">{list.map(f => <a key={f.id} href={`/proof/${f.id}`} target="_blank" rel="noopener"><img src={`/proof/${f.id}`} alt={`Proof: ${f.name}`} loading="lazy" /></a>)}</div>;

// Approve, or send it back with a reason. The same two answers for a ticket and for a whole project.
export const Decide = ({ kind, id, name }: { kind: "ticket" | "project"; id: number; name: string }) => { const key = kind === "ticket" ? "work" : "project";
  return <div className="acts answer"><RowButton action={kind === "ticket" ? approveWork : approveProject} label={kind === "ticket" ? "Approve and close" : "Approve as done"} main values={{ [key]: String(id) }} />
    <details><summary className="btn">Send it back</summary><Form action={kind === "ticket" ? returnWork : returnProject} button={`Send ${name} back`} keep><input type="hidden" name={key} value={id} /><label className="field"><span>What is still missing?</span><textarea name="text" rows={3} maxLength={1000} required /></label></Form></details></div>; };
export const WaitingBox = ({ at, children }: { at: string; children?: ReactNode }) => <div className="box hot-box"><h2>Waiting for approval</h2><p className="sub">Sent on {clock(at)}. An admin or a super admin checks it.</p>{children}</div>;

const waiting = (work: Work[], list: Project[]) => ({ work: work.filter(w => w.state === "check").sort((a, b) => a.sent_at!.localeCompare(b.sent_at!)), list: list.filter(p => p.asked_at) });
const asks = (p: Project) => `${p.asked_by?.name ?? "A closed account"} says it is done, ${clock(p.asked_at!)}`;

const SHOW = 20;
export const Approvals = () => teamPage("approvals", async () => {
  const w = waiting(...await Promise.all([tickets(), projects()])), pages = await Promise.all(w.work.slice(0, SHOW).map(x => call<WorkPage>("work_page", { p_work: x.id })));
  return <><h1>Approvals</h1><p className="sub">Finished work waits here for your answer. Nothing counts as done before you approve it.</p>
    <section><h2>Tickets to approve, {w.work.length}</h2>{pages.length ? <ul className="notes">{pages.map(x => { const n = x.notes.filter(y => y.kind === "sent").at(-1); return <li key={x.id}><p className="by"><b><a href={`/board/${x.id}`}>{x.title}</a></b> <Tag w={x} /></p><p className="by">DEV-{x.id}{x.project && `, ${x.project}`}. Sent by {x.sent_by?.name ?? "a closed account"}, {clock(x.sent_at!)}</p>
      {n && <><p className="long">{n.body}</p>{n.link && <p><a href={n.link} target="_blank" rel="noopener noreferrer">See the change on GitHub</a></p>}<Proofs list={n.proofs} /></>}<Decide kind="ticket" id={x.id} name={`DEV-${x.id}`} /></li>; })}</ul> : <p className="empty">No ticket is waiting.</p>}{w.work.length > SHOW && <p className="sub">The oldest {SHOW} are shown first.</p>}</section>
    <section><h2>Projects to approve, {w.list.length}</h2>{w.list.length ? <ul className="notes">{w.list.map(p => <li key={p.id}><p className="by"><b><a href={`/projects/${p.id}`}>{p.name}</a></b></p><p className="by">{asks(p)}. {p.done} {p.done === 1 ? "ticket" : "tickets"} closed</p><p><a href={p.repo} target="_blank" rel="noopener noreferrer">See the code on GitHub</a>{p.live_url && <>, <a href={p.live_url} target="_blank" rel="noopener noreferrer">open the live version</a></>}</p><Decide kind="project" id={p.id} name="it" /></li>)}</ul> : <p className="empty">No project is waiting.</p>}</section></>;
});

// The short list on the dashboards of admins and super admins
export async function ToApprove() {
  const w = waiting(...await Promise.all([tickets(), projects()])), rows = [...w.work.map(x => ({ key: `w${x.id}`, title: x.title, text: `DEV-${x.id}, finished by ${x.sent_by?.name ?? "a closed account"}, ${clock(x.sent_at!)}`, href: `/board/${x.id}` })), ...w.list.map(p => ({ key: `p${p.id}`, title: p.name, text: asks(p), href: `/projects/${p.id}` }))];
  return <section><h2>Work waiting for your approval</h2>{rows.length ? <><ul className="rows">{rows.slice(0, 5).map(r => <li key={r.key}><span><b>{r.title}</b><small>{r.text}</small></span><a className="btn" href={r.href}>Check it</a></li>)}</ul>{rows.length > 5 && <div className="acts"><a className="btn" href="/approvals">See all {rows.length}</a></div>}</> : <p className="empty">No finished work is waiting.</p>}</section>;
}
