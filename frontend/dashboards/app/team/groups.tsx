import { Pal } from "../home";
import { groups, people, projects } from "./shell";
import { deleteGroup, giveProject, saveGroup } from "./actions";
import { Bars, Tiles, many } from "../charts";
import { Form, RowButton } from "../forms";
import type { Person, Project, TeamGroup } from "@/lib/workspace";

const isDev = (p: Person) => p.roles.includes("developer"), active = (p: Project) => p.status !== "completed" && p.status !== "stopped";
const Pick = ({ g, devs }: { g?: TeamGroup; devs: Person[] }) => <><label className="field"><span>Name of the group</span><input name="name" maxLength={60} required defaultValue={g?.name} placeholder="For example: Shop team" /></label>
  <fieldset className="members"><legend>Who is in it</legend>{devs.map(p => <label className="tick" key={p.id}><input type="checkbox" name="person" value={p.id} defaultChecked={g?.people.some(x => x.id === p.id)} /><span>{p.name}<small>{p.projects.length ? many(p.projects.length, "project") : "No project yet"}</small></span></label>)}</fieldset></>;

// On the Developers page. Everyone sees the groups, admins and super admins change them.
export async function Groups({ team, lead }: { team: Person[]; lead: boolean }) {
  const [list, all] = await Promise.all([groups(), lead ? projects() : []]), devs = team.filter(p => isDev(p) && p.ready), open = all.filter(active);
  return <section><h2>Groups</h2><p className="sub">Give a project to a group, and everyone in it works on that project.</p>
    {list.length ? <ul className="rows">{list.map(g => <li key={g.id}><span><b>{g.name}</b><small>{g.people.length ? g.people.map(p => p.name).join(", ") : "Nobody is in it now"}</small></span><span>{g.projects.length ? g.projects.map((p, i) => <span key={p.id}>{i > 0 && ", "}<a href={`/projects/${p.id}`}>{p.name}</a></span>) : <span className="mute">No project yet</span>}</span>
      {lead && <details className="more"><summary>Give a project or change the group</summary><div className="two"><div className="box"><h3>Give a project</h3>{open.some(p => p.group?.id !== g.id) ? <Form action={giveProject} button="Give it to this group"><input type="hidden" name="group" value={g.id} /><label className="field"><span>Project</span><select name="project" defaultValue="" required><option value="" disabled>Choose the project</option>{open.filter(p => p.group?.id !== g.id).map(p => <option key={p.id} value={p.id}>{p.name}{p.group && ` (now with ${p.group.name})`}</option>)}</select></label></Form> : <p className="mute">No other project is open.</p>}</div>
        <div className="box"><h3>Change the group</h3><Form action={saveGroup} button="Save" keep key={g.name + g.people.map(p => p.id)}><input type="hidden" name="group" value={g.id} /><Pick g={g} devs={devs} /></Form><RowButton action={deleteGroup} label="Delete the group" ask={`Delete the group ${g.name}? Its projects stay, but nobody has them through this group any more.`} values={{ group: String(g.id) }} /></div></div></details>}</li>)}</ul> : <p className="empty">No groups yet.</p>}
    {lead && (devs.length ? <details className="box narrow"><summary><b>Make a group</b></summary><Form action={saveGroup} button="Make the group"><Pick devs={devs} /></Form></details> : <p className="sub">A group needs a core developer who has completed their profile.</p>)}</section>;
}

// Who has work and who is free, on the dashboards of admins and super admins
export async function WhoWorks() {
  const [team, list] = await Promise.all([people(), projects()]), devs = team.filter(isDev).sort((a, b) => b.projects.length - a.projects.length), busy = devs.filter(p => p.projects.length), free = devs.filter(p => !p.projects.length), taken = new Set(team.flatMap(p => p.projects.map(x => x.id))), alone = list.filter(p => active(p) && !p.is_platform && !p.group && !taken.has(p.id));
  return <section><div className="head"><h2>Who is working on what</h2><a className="btn" href="/developers">Developers and groups</a></div>
    <Tiles list={[["Core developers", String(devs.length)], ["On a project", String(busy.length)], ["No project yet", String(free.length)], ["Projects without anyone", String(alone.length)]]} />
    <div className="charts"><Bars title="Projects of each developer" list={devs.slice(0, 12).map(p => ({ key: p.id, name: p.name, n: p.projects.length, text: many(p.projects.length, "project") }))} empty="No core developers yet." />
      <Bars title="Open tickets of each developer" list={devs.slice(0, 12).map(p => ({ key: p.id, name: p.name, n: p.open, text: `${p.open} open, ${p.doing} in work` }))} empty="No core developers yet." /></div>
    {busy.length > 0 && <><h3>Working on a project</h3><ul className="rows">{busy.map(p => <li key={p.id}><span className="id"><Pal id={p.id} /><span><b><a href={`/developers/${p.id}`}>{p.name}</a></b><small>{many(p.projects.length, "project")}, {many(p.open, "open ticket")}{p.groups.length > 0 && `. In ${p.groups.map(g => g.name).join(", ")}`}</small></span></span><span>{p.projects.map((x, i) => <span key={x.id}>{i > 0 && ", "}<a href={`/projects/${x.id}`}>{x.name}</a></span>)}</span></li>)}</ul></>}
    {free.length > 0 && <><h3>No project yet</h3><ul className="rows">{free.map(p => <li key={p.id}><span className="id"><Pal id={p.id} /><span><b><a href={`/developers/${p.id}`}>{p.name}</a></b><small>{p.ready ? p.open ? `${many(p.open, "open ticket")} without a project` : "Free to start" : "Profile not completed yet"}</small></span></span>{p.ready && <a className="btn" href={`/board/new?for=${p.id}`}>Give a ticket</a>}</li>)}</ul></>}
    {alone.length > 0 && <><h3>Projects without anyone</h3><ul className="rows">{alone.map(p => <li key={p.id}><span><b>{p.name}</b><small>{p.order_id ? `Order EZ-${p.order_id}` : "Added by hand"}</small></span><a className="btn" href={`/projects/${p.id}`}>Choose who works on it</a></li>)}</ul></>}</section>;
}
