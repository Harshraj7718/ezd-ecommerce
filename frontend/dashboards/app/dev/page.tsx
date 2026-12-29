import { devPage } from "./parts";
import { MyStrikes } from "../team/strikes";
import { Months, Stack, Tiles, lastMonths, many } from "../charts";
import { Bento, Feature, Home, Meter, TeamSide } from "../home";
import { STATES, isLate } from "@/lib/workspace";
import { Activity } from "../parts";
import { WorkCharts } from "../team/charts";
import { errorText, numbers } from "../team/projects";
import { Reminders, reminders } from "../team/others";
import { TicketRows, errorsIn, people, projects, tickets } from "../team/shell";

export const metadata = { title: "Core developer" };
export default () => devPage("overview", async () => {
  const [list, work, team] = await Promise.all([projects(), tickets(), people()]), me = team.find(p => p.is_me)!, open = work.filter(w => !w.closed_at), mine = open.filter(w => w.for?.id === me.id), broken = errorsIn(list), soon = reminders(work, list, me.id, false);
  const mineDone = work.filter(w => w.closed_at && w.closed_by?.id === me.id);
  return <><div className="head"><div><h1>Overview</h1><p className="sub">Hello, {me.name}. {mine.length ? `${many(mine.length, "ticket")} for you.` : "No ticket is waiting for you."}</p></div><div className="btns"><a className="btn" href="/board">All tickets</a><a className="btn main" href="/board/new">Raise a ticket</a></div></div><MyStrikes />
    <Home side={<TeamSide />}><Bento first={<Feature title="Your work" label="Open tickets for you" value={String(mine.length)} more={[["Late", String(mine.filter(isLate).length)], ["Finished", String(me.done)], ["Projects", String(me.projects.length)]]}><Months title="Tickets you closed" bars={lastMonths().map(m => { const n = mineDone.filter(w => m.has(w.closed_at!)).length; return { name: m.name, n, label: String(n), tip: `${m.full}: ${many(n, "ticket")}` }; })} /></Feature>}>
      <Meter title="Your tickets" done={["Finished", `${me.done} of ${me.done + mine.length}`]} left={["Still open", String(mine.length)]} part={me.done} whole={me.done + mine.length} /><div className="charts one"><Stack title="What you have now" groups={STATES.slice(0, 3).map(([, name, text]) => [name, text])} count={STATES.slice(0, 3).map(([s]) => mine.filter(w => w.state === s).length)} one="ticket" /></div></Bento>
    <Tiles list={[...numbers(list), ["Open tickets", String(open.length)]]} />
    <section><h2>Projects showing errors</h2>{broken.length ? <ul className="rows">{broken.map(p => <li key={p.id}><a className="order" href={`/projects/${p.id}`}><span><b>{p.name}</b><small>{errorText(p)}</small></span><b className="bad">{many(p.errors.length, "error")}</b><span className="mute">See what is wrong</span></a></li>)}</ul> : <p className="empty">No project shows an error.</p>}</section>
    {soon.length > 0 && <section><h2>Reminders</h2><Reminders list={soon} /></section>}
    <section><h2>Your tickets</h2><TicketRows list={mine} empty="No ticket is waiting for you." /></section></Home>
    <WorkCharts list={list} work={work} team={team} />
    <Activity title="What everyone is doing" work /></>;
});
