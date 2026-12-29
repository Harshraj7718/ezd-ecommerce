import type { ReactNode } from "react";
import { NoAccess, Shell } from "../parts";
import { WORKSPACE, badges, workLinks } from "../team/links";
import { needTeam, type Access } from "@/lib/server";
import type { Power } from "@/lib/hosts";
import { STAGES, code, names } from "@/lib/orders";
import { jobs, late, needsFix, needsQuote, next, teamAgents, teamBuilders, teamOrders, teamPayouts, teamRefunds, teamTickets, type AgentRow, type BuilderRow, type Payout, type RefundRow, type TeamOrder, type Ticket } from "@/lib/admin";

// The last part is the work an admin needs for the page. One of them is enough. Today is for everyone.
const PAGES: [string, string, string, Power[]?][] = [["today", "Today", "/"], ["orders", "Orders", "/orders", ["orders"]], ["builders", "Agent sellers", "/builders", ["reviews"]], ["payouts", "Payouts", "/payouts", ["reviews"]], ["tickets", "Tickets", "/tickets", ["support"]],
  ["refunds", "Refunds", "/refunds", ["orders"]], ["clients", "Agent buyers", "/clients", ["orders", "support"]], ["shop", "Shop", "/shop", ["reviews"]]];
export const ICONS: Record<string, string> = {
  today: "M4 5h16v16H4zM4 10h16M8 2v5M16 2v5M8 15l3 3 5-5", orders: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10", tickets: "M4 4h16v12H9l-5 4zM8 8h8M8 12h5",
  builders: "M5 8h14v11H5zM12 8V4M9 13v2M15 13v2M2 12v4M22 12v4", payouts: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  refunds: "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", clients: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM3.5 21c1-4.5 4.5-6 8.5-6s7.5 1.5 8.5 6", shop: "M3 9l2-6h14l2 6M5 9v12h14V9M3 9h18M10 21v-6h4v6"
};
// Lists an admin may not see are empty. can says which ones those are.
export type Data = { me: Access; can: (p: Power) => boolean; orders: TeamOrder[]; tickets: Ticket[]; refunds: RefundRow[]; builders: BuilderRow[]; agents: AgentRow[]; payouts: Payout[] };

// Every admin page goes through here. Nothing is loaded before the access check has passed.
export async function adminPage(on: string, body: (d: Data) => ReactNode | Promise<ReactNode>) {
  const { me, allowed } = await needTeam("admin");
  if (!allowed) return <NoAccess me={me} label="Admin" />;
  const can = (p: Power) => me.powers.includes(p), pages = PAGES.filter(p => !p[3] || p[3].some(can));
  const [orders, tickets, refunds, builders, agents, payouts] = await Promise.all([can("orders") ? teamOrders() : [], can("support") ? teamTickets() : [], can("orders") ? teamRefunds() : [], can("reviews") ? teamBuilders() : [], can("reviews") ? teamAgents() : [], can("reviews") ? teamPayouts() : []]);
  const count: Record<string, number> = { today: jobs(orders, tickets, refunds, builders, agents, payouts).length };
  // The page first, then the numbers: opening a chat clears its number.
  const page = [...pages, ...WORKSPACE].some(p => p[0] === on) ? await body({ me, can, orders, tickets, refunds, builders, agents, payouts }) : <><h1>This page is not part of your work</h1><p className="sub">A super admin can change what you do.</p></>, team = await badges();
  return <Shell me={me} label="Admin" on={on} main={pages.map(([key, name, href]) => ({ key, name, href, icon: ICONS[key], count: count[key] }))} work={workLinks(team, { board: "Work tickets" })}>{page}</Shell>;
}

export const OrderLine = ({ o }: { o: TeamOrder }) => <li><a className="order" href={`/orders/${o.id}`}><span><b>{names(o)}</b><small>{o.business}, {code(o)}</small></span><span>{o.closed_at ? "Closed" : STAGES[o.stage]}</span><span className={late(o) || needsFix(o) ? "bad" : needsQuote(o) ? "hot" : "mute"}>{next(o)}</span></a></li>;
export const TicketLine = ({ t }: { t: Ticket }) => <li><a className="order" href={`/tickets/${t.id}`}><span><b>{t.title}</b><small>{t.business}, T-{t.id}</small></span><span className="bad">{t.is_open && t.urgent && "Urgent"}</span><span className={t.is_open && !t.answered ? "hot" : "mute"}>{!t.is_open ? "Closed" : t.answered ? "Answered" : "Waiting for you"}</span></a></li>;
