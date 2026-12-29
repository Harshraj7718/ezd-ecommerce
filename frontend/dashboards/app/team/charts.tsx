import { projects, people, tickets } from "./shell";
import { Bars, Pairs, Stack } from "../charts";
import { STATES, today, type Person, type Project, type Work } from "@/lib/workspace";

const inIndia = (t: string) => new Date(new Date(t).getTime() + 5.5 * 36e5).toISOString().slice(0, 10);
const short = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

// The graphs about developer work. The overview of all three team dashboards shows the same ones.
export function WorkCharts({ list, work, team }: { list: Project[]; work: Work[]; team: Person[] }) {
  const open = work.filter(w => !w.closed_at), devs = team.filter(p => p.roles.includes("developer") || p.open + p.done > 0).sort((a, b) => b.done - a.done || b.open - a.open).slice(0, 8);
  // Six weeks of seven days each. The last one ends today.
  const weeks = Array.from({ length: 6 }, (_, i) => { const from = today(-7 * (5 - i) - 6), to = today(-7 * (5 - i)), has = (t: string | null) => !!t && inIndia(t) >= from && inIndia(t) <= to; return { name: short(from), full: `${short(from)} to ${short(to)}`, n: [work.filter(w => has(w.raised_at)).length, work.filter(w => has(w.closed_at)).length] as [number, number] }; });
  const errors = new Map<string, number>(); for (const p of list) if (p.status !== "stopped") for (const e of p.errors) errors.set(e, (errors.get(e) ?? 0) + 1);
  const count = (...s: string[]) => list.filter(p => s.includes(p.status)).length;
  return <div className="charts"><Pairs title="Tickets each week" names={["Raised", "Closed"]} bars={weeks} />
    <Stack title="Open tickets" groups={STATES.slice(0, 3).map(([, name, text]) => [name, text])} count={STATES.slice(0, 3).map(([s]) => open.filter(w => w.state === s).length)} one="ticket" />
    <Stack title="Projects" groups={[["Being built", "Also those in testing"], ["Live", "In use now"], ["Completed", "Finished, with the code on GitHub"]]} count={[count("building", "testing"), count("live"), count("completed")]} one="project" />
    <Bars title="Open errors by type" list={[...errors].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, n]) => ({ key: name, name, n, text: `${n} open` }))} empty="No errors are open." />
    <Bars title="Tickets of each person" list={devs.map(p => ({ key: p.id, name: p.name, n: p.done, text: `${p.done} closed, ${p.open} open` }))} empty="No developers yet." /></div>;
}
export async function DeveloperWork() {
  const [list, work, team] = await Promise.all([projects(), tickets(), people()]);
  return <section><h2>Developer work</h2><WorkCharts list={list} work={work} team={team} /></section>;
}
