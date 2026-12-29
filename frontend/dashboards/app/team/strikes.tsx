import { call } from "@/lib/orders";
import { when } from "../parts";

// A strike is a formal warning from a super admin. The database gives super admins all of them, and everyone else only their own.
export type Strike = { id: number; user: string; reason: string; at: string; by: string | null };
export const strikes = () => call<Strike[]>("team_strikes");
export const StrikeList = ({ list }: { list: Strike[] }) => <ul className="rows">{list.map((s, i) => <li key={s.id}><span><b className="bad">Strike {i + 1}</b><small>{s.reason}</small></span><small className="mute">{s.by ? `From ${s.by}, ` : ""}{when(s.at)}</small></li>)}</ul>;

// On the first page of admins and core developers, only when they have one
export async function MyStrikes() {
  const list = await strikes();
  return list.length ? <section className="box warned" role="status"><h2>You have {list.length === 1 ? "a strike" : `${list.length} strikes`}</h2><p>A strike is a warning from a super admin. Only you and the super admins see it. If you think it is a mistake, write to them in Team chat.</p><StrikeList list={list} /></section> : null;
}
