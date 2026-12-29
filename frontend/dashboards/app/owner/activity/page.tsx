import { ownerPage } from "../parts";
import { Activity } from "../../parts";

const AREAS: [string, string][] = [["", "Everything"], ["owner", "Super admins"], ["admin", "Admins"], ["technical", "Core developers"], ["account", "Agent buyers and agent sellers"]];
export const metadata = { title: "Activity" };
export default async function Page({ searchParams }: { searchParams: Promise<{ area?: string; before?: string }> }) {
  const q = await searchParams, area = AREAS.some(a => a[0] === q.area) ? q.area! : "", before = /^\d{1,15}$/.test(String(q.before)) ? Number(q.before) : undefined;
  const link = (a: string, b?: number) => { const s = new URLSearchParams({ ...(a && { area: a }), ...(b && { before: String(b) }) }).toString(); return s ? `/activity?${s}` : "/activity"; };
  return ownerPage("activity", () => <><h1>Activity</h1><p className="sub">Who did what and when. Nobody can change or delete this list.</p><nav className="chips" aria-label="Filter">{AREAS.map(([key, name]) => <a key={key} href={link(key)} aria-current={key === area ? "true" : undefined}>{name}</a>)}</nav>
    <Activity title={before ? "Older" : "Newest first"} area={area} before={before} older={id => link(area, id)} /></>);
}
