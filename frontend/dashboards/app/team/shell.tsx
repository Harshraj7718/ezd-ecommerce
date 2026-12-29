import { cache } from "react";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { adminPage } from "../admin/parts";
import { devPage } from "../dev/parts";
import { ownerPage } from "../owner/parts";
import { call, day } from "@/lib/orders";
import { currentTeam } from "@/lib/server";
import { STATES, isLate, label, type AppError, type Person, type Project, type TeamGroup, type Work } from "@/lib/workspace";

// The same page inside whichever team dashboard is open. Each one checks access before anything loads.
export async function teamPage(on: string, body: (lead: boolean) => ReactNode | Promise<ReactNode>) {
  const team = await currentTeam();
  return team === "admin" ? adminPage(on, () => body(true)) : team === "owner" ? ownerPage(on, () => body(true)) : team === "dev" ? devPage(on, () => body(false)) : notFound();
}
// Several parts of one page use these lists. cache asks the database only once for each page.
export const projects = cache(() => call<Project[]>("team_projects"));
export const tickets = cache(() => call<Work[]>("team_work"));
export const people = cache(() => call<Person[]>("team_people"));
export const groups = () => call<TeamGroup[]>("team_groups");
export const recorded = () => call<AppError[]>("list_errors").then(l => l.filter(e => !e.fixed_at));

export const Tag = ({ w }: { w: Work }) => <span className={`tag ${w.type}`}>{label(w)}</span>;
export const Due = ({ w }: { w: Work }) => w.due_on ? <span className={isLate(w) ? "bad" : "mute"}>{isLate(w) ? "Late, was due" : "Due"} {day(w.due_on)}</span> : null;
export const TicketRows = ({ list, empty }: { list: Work[]; empty: string }) => list.length ? <ul className="rows">{list.map(w => <li key={w.id}><a className="order" href={`/board/${w.id}`}>
  <span><b>{w.title}</b><small>DEV-{w.id}, {w.project ?? "no project"}. Raised by {w.by?.name ?? "a closed account"}</small></span><span><Tag w={w} />{w.urgent && !w.closed_at && <> <b className="bad">Urgent</b></>}</span>
  <span>{w.closed_at ? <span className="mute">Closed by {w.closed_by?.name ?? "a closed account"}, {day(w.closed_at)}</span> : <>{STATES.find(s => s[0] === w.state)![1]}<small>{w.sent_by ? `Sent by ${w.sent_by.name}` : w.for ? `For ${w.for.name}` : "Nobody has it yet"}</small><Due w={w} /></>}</span></a></li>)}</ul> : <p className="empty">{empty}</p>;
export const errorsIn = (list: Project[]) => list.filter(p => p.errors.length && p.status !== "stopped");
