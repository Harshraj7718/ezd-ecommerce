import { notFound } from "next/navigation";
import { Due, Tag, people, projects, recorded, teamPage, tickets } from "./shell";
import { Decide, Proofs, WaitingBox } from "./approvals";
import { changeWork, commentWork, moveWork, reopenWork } from "./actions";
import { CloseForm, Columns, RaiseForm } from "./client";
import { Write } from "../account/client";
import { Form, RowButton } from "../forms";
import { call, day } from "@/lib/orders";
import { SOURCES, STATES, TYPES, clock, isLate, label, today, type Work, type WorkPage, type WorkType } from "@/lib/workspace";

const one = (v: unknown) => typeof v === "string" ? v : "";
type Query = { searchParams: Promise<Record<string, string | string[]>> };
export const Board = async ({ searchParams }: Query) => {
  const q = await searchParams, type = Object.hasOwn(TYPES, one(q.type)) ? one(q.type) as WorkType : "", project = one(q.project), person = one(q.for);
  return teamPage("board", async () => {
    const [all, team, list] = await Promise.all([tickets(), people(), projects()]), me = team.find(p => p.is_me)?.id ?? "", who = person === "me" ? me : person;
    const fits = (w: Work) => (!type || w.type === type) && (!project || String(w.project_id) === project) && (!who || (who === "none" ? !w.closed_at && !w.for : w.for?.id === who)), seen = all.filter(fits), done = seen.filter(w => w.state === "done");
    const cards = [...seen.filter(w => w.state !== "done"), ...done.slice(0, 10)].map(w => ({ id: w.id, state: w.state, body: <a href={`/board/${w.id}`} draggable={false}><Tag w={w} />{w.urgent && !w.closed_at && <b className="bad"> Urgent</b>}<b className="name">{w.title}</b><small>DEV-{w.id}{w.project && `, ${w.project}`}</small><small>{w.closed_at ? `Closed by ${w.closed_by?.name ?? "a closed account"}, ${day(w.closed_at)}` : w.for ? `For ${w.for.name}` : "Nobody has it yet"}</small><small>Raised by {w.by?.name ?? "a closed account"}</small><Due w={w.closed_at ? { ...w, due_on: null } : w} /></a> }));
    return <><div className="head"><div><h1>Tickets</h1><p className="sub">Drag a ticket to its next step, or open it and move it there.</p></div><a className="btn main" href="/board/new">Raise a ticket</a></div>
      <form className="filters" action="/board"><label className="field"><span>For</span><select name="for" defaultValue={person}><option value="">Everyone</option><option value="me">Me</option><option value="none">Nobody yet</option>{team.filter(p => !p.is_me).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="field"><span>Project</span><select name="project" defaultValue={project}><option value="">All projects</option>{list.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="field"><span>Type</span><select name="type" defaultValue={type}><option value="">All types</option>{Object.entries(TYPES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label><button className="btn">Show</button></form>
      <Columns list={cards} columns={STATES.map(([state, name, text]) => ({ state, name, text, count: seen.filter(w => w.state === state).length }))} />{done.length > 10 && <p className="sub">Done shows the last 10. Open a project or a person to see more.</p>}</>;
  });
};

export const NewTicket = async ({ searchParams }: Query) => {
  const q = await searchParams;
  return teamPage("board", async () => {
    const [list, team, errors] = await Promise.all([projects(), people(), one(q.error) ? recorded() : []]), e = errors.find(x => String(x.id) === one(q.error) && !x.work); if (one(q.error) && !e) notFound();
    return <><a className="back" href="/board">Back to tickets</a><h1>Raise a ticket</h1>{e && <p className="sub">For the recorded error on {e.page}. Closing the ticket marks the error as fixed.</p>}
      <RaiseForm projects={list.filter(p => p.status !== "stopped").map(p => ({ id: p.id, name: p.name }))} people={team.filter(p => p.ready).map(p => ({ id: p.id, name: p.is_me ? `${p.name} (you)` : p.name }))} from={today()} pick={{ type: e || q.type === "error" ? "error" : "build", project: one(q.project), person: one(q.for), title: e ? e.message.slice(0, 140) : "", details: e ? `${SOURCES[e.source]}, ${e.page}\n${e.message}` : "", error: e && String(e.id) }} /></>;
  });
};

const HEAD = { said: "", closed: "closed the ticket", opened: "opened it again", sent: "finished it and asked for approval", approved: "approved it", returned: "sent it back" };
export const Ticket = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params; if (!/^\d{1,15}$/.test(id)) notFound();
  return teamPage("board", async lead => {
    const [w, team] = await Promise.all([call<WorkPage | null>("work_page", { p_work: Number(id) }), people()]); if (!w) notFound();
    const work = String(w.id), others = w.state === "check" ? [] : STATES.filter(([s]) => s !== "done" && s !== "check" && s !== w.state), facts: [string, string][] = [["Type", label(w)], ["For", w.for?.name ?? "Nobody yet"], ["Raised by", w.by?.name ?? "A closed account"], ["Raised", clock(w.raised_at)], ["Due", w.due_on ? day(w.due_on) : "No date"]];
    if (w.closed_at) facts.push(["Closed by", w.closed_by?.name ?? "A closed account"], ["Closed", clock(w.closed_at)], ...(w.approved_by ? [["Approved by", w.approved_by.name] as [string, string]] : []));
    return <><a className="back" href="/board">Back to tickets</a><div className="head"><div><h1>{w.title}</h1><p className="sub">DEV-{w.id}{w.project && <>, <a href={`/projects/${w.project_id}`}>{w.project}</a></>}. {STATES.find(s => s[0] === w.state)![1]}.{w.urgent && !w.closed_at && <b className="bad"> Urgent.</b>}{isLate(w) && <b className="bad"> Late.</b>}</p></div>
        {!w.closed_at && <div className="btns">{others.map(([s, name]) => <RowButton key={s} action={moveWork} label={`Move to ${name}`} values={{ work, from: w.state, to: s }} />)}</div>}</div>
      <div className="split"><div><section><h2>Details</h2>{w.details ? <p className="long">{w.details}</p> : <p className="empty">No details were written.</p>}{w.error && <p className="note">Recorded error on {w.error.page}: {w.error.message}. It happened {w.error.count === 1 ? "once" : `${w.error.count} times`}, last {clock(w.error.last_at)}.</p>}</section>
        <section><h2>Comments</h2>{w.notes.length > 0 && <ol className="notes">{w.notes.map(n => <li key={n.id} className={n.kind}><p className="by"><b>{n.by ?? "A closed account"}</b> {HEAD[n.kind]} <time dateTime={n.at}>{clock(n.at)}</time></p>{n.body && <p className="long">{n.body}</p>}{n.link && <p><a href={n.link} target="_blank" rel="noopener noreferrer">See the change on GitHub</a></p>}
          <Proofs list={n.proofs} /></li>)}</ol>}<Write action={commentWork} id={w.id} name="work" label="Write a comment" /></section></div>
        <aside>{w.state === "check" && (lead ? <div className="box hot-box"><h2>Waiting for your approval</h2><p className="sub">{w.sent_by?.name ?? "A closed account"} finished it on {clock(w.sent_at!)}. The proof is in the comments.</p><Decide kind="ticket" id={w.id} name={`DEV-${w.id}`} /></div> : <WaitingBox at={w.sent_at!}><div className="acts"><RowButton action={moveWork} label="Take it back" values={{ work, from: "check", to: "doing" }} /></div></WaitingBox>)}
          <div className="box"><h2>Ticket</h2><dl>{facts.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
          {w.closed_at ? <details className="box"><summary><b>Open it again</b></summary><Form action={reopenWork} button="Open it again" keep><input type="hidden" name="work" value={work} /><label className="field"><span>Why?</span><textarea name="why" rows={3} maxLength={2000} required /></label></Form></details>
            : <><details className="box"><summary><b>Change who, when or urgency</b></summary><Form action={changeWork} button="Save" keep key={`${w.for?.id}${w.due_on}${w.urgent}`}><input type="hidden" name="work" value={work} /><label className="field"><span>Who does it?</span><select name="for" defaultValue={w.for?.id ?? ""}><option value="">Nobody yet</option>{team.filter(p => p.ready).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="field"><span>Due date</span><input type="date" name="due" defaultValue={w.due_on ?? ""} /></label><label className="tick"><input type="checkbox" name="urgent" defaultChecked={w.urgent} /><span>This is urgent</span></label></Form></details>
              {w.state !== "check" && <div className="box" id="close"><h2>{lead ? "Close the ticket" : "Finished?"}</h2>{!lead && <p className="sub">Send your proof. An admin checks it and closes the ticket.</p>}<CloseForm work={w.id} lead={lead} /></div>}</>}</aside></div></>;
  });
};
