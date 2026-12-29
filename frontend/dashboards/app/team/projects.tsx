import { notFound } from "next/navigation";
import { TicketRows, errorsIn, groups, people, projects, recorded, teamPage, tickets } from "./shell";
import { Decide, WaitingBox } from "./approvals";
import { askProject, giveProject, linkProject, moveProject, saveProject } from "./actions";
import { Tiles, many } from "../charts";
import { Form, RowButton } from "../forms";
import { Activity } from "../parts";
import { day } from "@/lib/orders";
import { SOURCES, STATUS, clock, kinds, type Person, type Project, type ProjectStatus, type TeamGroup } from "@/lib/workspace";

const SHOW: Record<string, [string, (p: Project) => boolean]> = { all: ["All", () => true], building: ["Being built", p => p.status === "building" || p.status === "testing"], live: ["Live", p => p.status === "live"], completed: ["Completed", p => p.status === "completed"], errors: ["With errors", p => errorsIn([p]).length > 0], code: ["No GitHub link", p => p.status === "live" && !p.repo] };
export const numbers = (list: Project[]): [string, string][] => [["Projects live", String(list.filter(SHOW.live[1]).length)], ["Completed", String(list.filter(SHOW.completed[1]).length)], ["Being built", String(list.filter(SHOW.building[1]).length)], ["Showing errors", String(errorsIn(list).length)]];
const Fields = ({ p, team }: { p?: Project; team: Person[] }) => <><label className="field"><span>Name of the project</span><input name="name" maxLength={120} required defaultValue={p?.name} /></label><label className="field"><span>What it is for</span><textarea name="about" rows={3} maxLength={1000} defaultValue={p?.about} /></label>
  <label className="field"><span>Who leads it</span><select name="lead" defaultValue={p?.lead?.id ?? ""}><option value="">Nobody yet</option>{team.filter(x => x.ready).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label></>;
const GroupField = ({ list, now }: { list: TeamGroup[]; now?: number }) => <label className="field"><span>Group that works on it</span><select name="group" defaultValue={now ?? ""}><option value="">No group</option>{list.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>;

export const Projects = async ({ searchParams }: { searchParams: Promise<{ show?: string }> }) => {
  const q = String((await searchParams).show), show = Object.hasOwn(SHOW, q) ? q : "all";
  return teamPage("projects", async lead => {
    const [list, team, all] = await Promise.all([projects(), lead ? people() : [], lead ? groups() : []]), seen = list.filter(SHOW[show][1]);
    return <><h1>Projects</h1><p className="sub">Every paid order for one of our own agents shows up here by itself.</p><Tiles list={numbers(list)} />
      <nav className="chips after-tiles" aria-label="Which projects">{Object.entries(SHOW).map(([k, [name]]) => <a key={k} href={k === "all" ? "/projects" : `/projects?show=${k}`} aria-current={k === show ? "true" : undefined}>{name}</a>)}</nav>
      {seen.length ? <ul className="rows">{seen.map(p => <li key={p.id}><a className="order" href={`/projects/${p.id}`}><span><b>{p.name}</b><small>{p.order_id ? `Order EZ-${p.order_id}. ` : ""}{p.lead ? `Led by ${p.lead.name}` : "Nobody leads it yet"}{p.group && `. Group ${p.group.name}`}</small></span><span className={p.status === "live" || p.status === "completed" ? "ok" : ""}>{STATUS[p.status]}</span>
        <span>{p.errors.length > 0 && <b className="bad">{many(p.errors.length, "error")}</b>}<small>{many(p.open, "open ticket")}, {p.done} done</small>{p.asked_at && <small className="hot">Waiting for approval</small>}{SHOW.code[1](p) && <small className="hot">GitHub link needed</small>}</span></a></li>)}</ul> : <p className="empty">No projects here.</p>}
      {lead && <section className="narrow"><details className="box"><summary><b>Add a project by hand</b></summary><Form action={saveProject} button="Add the project" keep><Fields team={team} />{all.length > 0 && <GroupField list={all} />}</Form></details></section>}</>;
  });
};

const NEXT: Record<ProjectStatus, ProjectStatus[]> = { building: ["testing", "live", "stopped"], testing: ["live", "building", "stopped"], live: ["completed", "testing"], completed: ["live"], stopped: ["building"] };
const PRESS: Record<ProjectStatus, string> = { building: "Back to building", testing: "Move to testing", live: "Mark as live", completed: "Mark as completed", stopped: "Stop it" };
export const ProjectPage = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  return teamPage("projects", async lead => {
    const p = (await projects()).find(x => String(x.id) === id); if (!p) notFound();
    const [work, team, errors, all] = await Promise.all([tickets(), lead ? people() : [], p.is_platform ? recorded() : [], lead ? groups() : []]), mine = work.filter(w => w.project_id === p.id), open = mine.filter(w => !w.closed_at), broken = open.filter(w => w.type === "error"), fresh = errors.filter(e => !e.work);
    // Only an admin says that a project is done, or opens a completed one again
    const moves = p.is_platform ? [] : NEXT[p.status].filter(s => lead ? !(p.asked_at && s === "completed") : s !== "completed" && p.status !== "completed").filter(s => !p.order_id || (p.status === "live" ? s === "completed" : p.status === "completed"));
    const facts: [string, string][] = [["Step", STATUS[p.status]], ["Led by", p.lead?.name ?? "Nobody yet"], ["Group", p.group?.name ?? "No group"], ["Added", day(p.created_at)]]; if (p.order_id) facts.splice(1, 0, ["Order", `EZ-${p.order_id}`]); if (p.live_at) facts.push(["Live since", day(p.live_at)]); if (p.completed_at) facts.push(["Completed", day(p.completed_at)]);
    return <><a className="back" href="/projects">Back to projects</a><div className="head"><div><h1>{p.name}</h1>{p.about && <p className="sub">{p.about}</p>}</div><div className="btns"><a className="btn main" href={`/board/new?project=${p.id}`}>Raise a ticket</a><a className="btn" href={`/chat/p${p.id}`}>Open the chat</a></div></div>
      <div className="split"><div><section><h2>Errors</h2>{broken.length + fresh.length ? <ul className="rows">
          {broken.map(w => <li key={`w${w.id}`}><a className="order" href={`/board/${w.id}`}><span><b>{w.kind}</b><small>{w.title}</small></span><span>DEV-{w.id}</span><span className="mute">{w.for ? `${w.for.name} is on it` : "Nobody has it yet"}</span></a></li>)}
          {fresh.slice(0, 30).map(e => <li key={`e${e.id}`}><span><b>{e.message}</b><small>{SOURCES[e.source]}, {e.page}. {e.count === 1 ? "Once" : `${e.count} times`}, last {clock(e.last_at)}</small>{e.came_back && <small className="bad">It was fixed before and came back</small>}</span><a className="btn" href={`/board/new?error=${e.id}`}>Make a ticket</a></li>)}</ul> : <p className="empty">No errors right now.</p>}</section>
        <section><h2>Open tickets</h2><TicketRows list={open.filter(w => w.type !== "error")} empty="Nothing else is open." /></section>
        {mine.length > open.length && <section><h2>Done</h2><TicketRows list={mine.filter(w => w.closed_at).slice(0, 20)} empty="" /></section>}
        <Activity title="Who did what" project={p.id} /></div>
        <aside>{p.asked_at ? lead ? <div className="box hot-box"><h2>Waiting for your approval</h2><p className="sub">{p.asked_by?.name ?? "A closed account"} says it is done, {clock(p.asked_at)}. A reason you write goes to the project chat.</p><Decide kind="project" id={p.id} name="it" /></div> : <WaitingBox at={p.asked_at} />
            : !lead && p.status === "live" && !p.is_platform && <div className="box"><h2>Is it done?</h2><p className="sub">{!p.repo ? "Add the GitHub link first. Then an admin can approve it." : p.open ? "Close its open tickets first. Then an admin can approve it." : "An admin checks it and marks it as completed."}</p>{p.repo && !p.open && <div className="acts"><RowButton action={askProject} label="Ask for approval" main values={{ project: String(p.id) }} /></div>}</div>}
          <div className="box"><h2>About</h2><dl>{facts.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{moves.length > 0 && <div className="acts">{moves.map(s => <RowButton key={s} action={moveProject} label={PRESS[s]} main={s === "completed" || s === "live"} ask={s === "stopped" ? `Stop ${p.name}?` : undefined} values={{ project: String(p.id), from: p.status, to: s }} />)}</div>}
            {p.order_id && (p.status === "building" || p.status === "testing") && <p className="sub">It moves when an admin moves order EZ-{p.order_id}.</p>}</div>
          <div className={p.status === "live" && !p.repo ? "box hot-box" : "box"}><h2>Code and website</h2><ul className="mini">{p.repo ? <li><a href={p.repo} target="_blank" rel="noopener noreferrer">Open the code on GitHub</a></li> : <li>{p.status === "live" ? <b className="hot">It is live. Add the GitHub link.</b> : <span className="mute">Add the GitHub link once the code is pushed.</span>}</li>}{p.live_url && <li><a href={p.live_url} target="_blank" rel="noopener noreferrer">Open the live version</a></li>}</ul>
            <details open={p.status === "live" && !p.repo}><summary>{p.repo ? "Change the links" : "Add the links"}</summary><Form action={linkProject} button="Save the links" keep><input type="hidden" name="project" value={p.id} /><label className="field"><span>GitHub link</span><input name="repo" maxLength={300} inputMode="url" defaultValue={p.repo} placeholder="https://github.com/name/repo" /></label><label className="field"><span>Live address, if it has one</span><input name="live" maxLength={300} inputMode="url" defaultValue={p.live_url} /></label></Form></details></div>
          {lead && p.status !== "completed" && p.status !== "stopped" && <div className="box"><h2>Who works on it</h2>{all.length ? <Form action={giveProject} button="Save" keep key={p.group?.id}><input type="hidden" name="project" value={p.id} /><GroupField list={all} now={p.group?.id} /></Form> : <p className="sub">Make a group under <a href="/developers">Developers</a>, then give it this project.</p>}</div>}
          {lead && <details className="box"><summary><b>Change the project</b></summary><Form action={saveProject} button="Save" keep><input type="hidden" name="project" value={p.id} /><Fields p={p} team={team} /></Form></details>}</aside></div></>;
  });
};
export const errorText = (p: Project) => kinds(p.errors);
