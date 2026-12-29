import type { WorkFile } from "./builder";
import type { Content } from "./builder";
import { call, code, day, due, half, names, rs, type Order } from "./orders";

export type TeamOrder = Order & { business_id: string; business: string; client: string | null; email: string | null; waiting_since: string | null; builder: string | null; commission: number | null; list_price: number | null; list_days: number | null };
export type Ticket = { id: number; title: string; is_open: boolean; urgent: boolean; opened_at: string; order_id: number | null; answered: boolean; last_at: string; business_id: string; business: string; client: string | null; email: string | null };
export type RefundRow = { id: number; amount: number; why: string; asked_at: string; status: "asked" | "returned" | "declined"; answer: string; decided_at: string | null; decided_by: string | null; order_id: number; half: 1 | 2; paid: number; business: string; can_decide: boolean; refund_limit: number };
export type Client = { id: string; name: string; social: string; website: string; since: string; people: { name: string; email: string; is_owner: boolean }[]; orders: number; paid: number };

export type PayLine = { order_id: number; agent: string; price: number; refunded: number; commission: number; before: number; amount: number };
export type BuilderRow = { id: string; status: "sent" | "changes" | "approved" | "rejected"; name: string; person: string; email: string; about: string; past_work: string; portfolio: string; github: string; legal_name: string; id_number: string; linkedin: string; files: WorkFile[]; country: string; id_kind: string; bank_name: string; bank_last: string; bank_code: string; bank_ok: boolean; has_paper: boolean; paper_changed: boolean; answer: string; sent_at: string; mine: boolean; blocked: boolean; same_id: boolean; can_sell: boolean; agents: number; owed: number; lines: PayLine[] };
export type Review = { decision: "approve" | "changes" | "reject"; version: number; answer: string; comments: Record<string, string>; by: string | null; at: string };
export type AgentRow = { id: number; status: "draft" | "sent" | "changes" | "approved" | "rejected"; version: number; draft: Content | null; live: Content | null; sent_at: string; answer: string; by: string; builder_id: string; mine: boolean; paused: boolean; hidden: boolean; reviews: Review[] };
export type Payout = { id: number; builder: string; builder_id: string; amount: number; status: "prepared" | "paid" | "declined"; prepared_by: string | null; prepared_at: string; decided_by: string | null; decided_at: string | null; answer: string; bank_name: string; bank_code: string; bank_account: string; can_decide: boolean; lines: { order_id: number; amount: number }[] };
export const teamBuilders = () => call<BuilderRow[]>("team_builders");
export const teamAgents = () => call<AgentRow[]>("team_agents");
export const teamPayouts = () => call<Payout[]>("team_payouts");
export const teamOrders = () => call<TeamOrder[]>("team_orders");
export const teamTickets = () => call<Ticket[]>("team_tickets");
export const teamRefunds = () => call<RefundRow[]>("team_refunds");

// Same rule as the database: nothing was paid, or all of it went back before the order was live.
export const canClose = (o: Order) => !o.closed_at && (!o.payments.length || o.stage < 7 && o.payments.every(p => p.refunds.reduce((n, r) => n + (r.status === "returned" ? r.amount : 0), 0) >= p.amount));

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
export const open = (o: Order) => o.stage < 7 && !o.closed_at;
export const needsQuote = (o: Order) => open(o) && !o.accepted_at && (o.stage === 0 || !!o.change_asked_at);
export const needsFix = (o: Order) => open(o) && !!o.accepted_at && !!o.change_asked_at;
export const late = (o: Order) => open(o) && !!o.due_on && o.due_on < today() && !o.ready_at;
const days = (from: string) => Math.max(0, Math.round((Date.parse(today()) - Date.parse(from.slice(0, 10))) / 864e5));

// What the team should do next on an order. The first match wins.
export function next(o: TeamOrder): string {
  if (o.closed_at) return o.said_no ? "Buyer said no" : `Closed ${day(o.closed_at)}`;
  if (o.stage === 7) return o.live_at ? `Live since ${day(o.live_at)}` : "Live";
  if (needsQuote(o)) return o.stage === 0 ? "Send a quote" : "Change the quote";
  if (needsFix(o)) return "Fix what the buyer asked";
  const d = due(o); if (d) return `Waiting for ${rs(half(o, d))}`;
  if (!o.accepted_at) return "Buyer is reading the quote";
  if (o.work_accepted_at) return "Ready to go live";
  if (o.ready_at) return "Buyer is testing it";
  if (late(o)) { const n = days(o.due_on!); return `${n} ${n === 1 ? "day" : "days"} late`; }
  return o.due_on ? `Ready by ${day(o.due_on)}` : "Set a date";
}

// We promise builders an answer in 3 working days, Monday to Friday.
export function slow(sent: string): boolean {
  let n = 0;
  for (let t = Date.parse(sent) + 864e5; t <= Date.now(); t += 864e5) if (![0, 6].includes(new Date(t + 19.8e6).getUTCDay())) n++;
  return n > 3;
}
export const canPrepare = (b: BuilderRow, payouts: Payout[]) => b.owed > 0 && b.bank_ok && !b.mine && !b.blocked && !payouts.some(y => y.status === "prepared" && y.builder_id === b.id);

// Everything waiting for the team, most urgent first, then oldest first
export type Job = { key: string; title: string; text: string; href: string; button: string; hot: boolean; since: string };
export function jobs(orders: TeamOrder[], tickets: Ticket[], refunds: RefundRow[], builders: BuilderRow[], agents: AgentRow[], payouts: Payout[]): Job[] {
  const list: Job[] = [], page = (o: TeamOrder) => `/orders/${o.id}`;
  for (const b of builders) if (!b.mine) {
    if (b.status === "sent") list.push({ key: `b${b.id}`, title: `Check ${b.name}`, text: `Agent seller application${slow(b.sent_at) ? ". Late" : ""}`, href: `/builders/${b.id}`, button: "Check", hot: slow(b.sent_at), since: b.sent_at });
    if (b.status === "approved" && !b.bank_ok) list.push({ key: `k${b.id}`, title: `Check the new bank details of ${b.name}`, text: "Payouts wait until then", href: `/builders/${b.id}`, button: "Check", hot: false, since: b.sent_at });
  }
  for (const a of agents) if (a.status === "sent" && !a.mine) list.push({ key: `a${a.id}`, title: `Check ${a.draft!.name}`, text: `${a.live ? "Update" : "New agent"} from ${a.by}${slow(a.sent_at) ? ". Late" : ""}`, href: `/agents/${a.id}`, button: "Check", hot: slow(a.sent_at), since: a.sent_at });
  for (const b of builders) if (canPrepare(b, payouts)) list.push({ key: `p${b.id}`, title: `${rs(b.owed)} is ready to pay out`, text: b.name, href: "/payouts", button: "Prepare", hot: false, since: new Date().toISOString() });
  for (const t of tickets) if (t.is_open && (t.urgent || !t.answered)) list.push({ key: `t${t.id}`, title: t.title, text: `${t.urgent ? "Urgent ticket" : "Ticket"} from ${t.business}`, href: `/tickets/${t.id}`, button: "Reply", hot: t.urgent, since: t.last_at });
  for (const r of refunds) if (r.status === "asked" && r.can_decide) list.push({ key: `r${r.id}`, title: `Refund of ${rs(r.amount)}`, text: `${r.business}, EZ-${r.order_id}`, href: "/refunds", button: "Look at it", hot: false, since: r.asked_at });
  for (const o of orders) {
    const who = `${o.business}, ${code(o)}`, add = (title: string, button: string, since: string, hot = false) => list.push({ key: `o${o.id}${title}`, title, text: who, href: page(o), button, hot, since });
    if (late(o)) add(`${names(o)} is ${next(o)}`, "Open", o.due_on!, true);
    if (needsQuote(o)) add(o.stage === 0 ? `Send a quote for ${names(o)}` : `Change the quote for ${names(o)}`, "Write quote", o.change_asked_at ?? o.placed_at);
    else if (needsFix(o)) add(`Fix ${names(o)}`, "Open", o.change_asked_at!, true);
    if (open(o) && o.work_accepted_at && o.payments.some(p => p.half === 2)) add(`${names(o)} is paid. Put it live`, "Open", o.work_accepted_at);
    if (!o.closed_at && o.waiting_since && !o.change_asked_at) add(`${o.client ?? "The client"} wrote to you`, "Reply", o.waiting_since);
  }
  return list.sort((a, b) => Number(b.hot) - Number(a.hot) || a.since.localeCompare(b.since));
}
