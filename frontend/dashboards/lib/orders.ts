import { backend } from "./server";

export const STAGES = ["Request", "Quote", "Research", "Design", "Development", "Integrations", "Testing", "Live"];
// Why a buyer wants money back. The same list as in the database.
export const CAUSES: [string, string][] = [["not_needed", "No longer needed"], ["late", "It took too long"], ["not_working", "It does not work well"], ["not_agreed", "Not what we agreed"], ["price", "The price"], ["other", "Another reason"]];
// Why a buyer says no to a quote. The same list as in the database.
export const NO_CAUSES: [string, string][] = [["price", "The price is too high"], ["late", "It takes too long"], ["not_fit", "Not what I need"], ["someone_else", "I chose someone else"], ["not_now", "Not now, maybe later"], ["other", "Another reason"]];
export const saidNo = (o: { said_no: string | null; close_reason: string }) => [NO_CAUSES.find(c => c[0] === o.said_no)?.[1], o.close_reason].filter(Boolean).join(". ");
export type Refund = { id: number; amount: number; status: "asked" | "returned" | "declined"; answer: string; asked_at: string };
export type Payment = { id: number; half: 1 | 2; amount: number; method: string; paid_at: string; refunds: Refund[] };
export type OrderFile = { id: string; label: string; asked: boolean; file_name: string | null; uploaded_at: string | null };
export type Order = {
  id: number; stage: number; placed_at: string; note: string; wants_support: boolean; team: string; scope: string; price: number | null; days: number | null; due_on: string | null; test_url: string | null;
  accepted_at: string | null; change_asked_at: string | null; ready_at: string | null; work_accepted_at: string | null; live_at: string | null; closed_at: string | null; close_reason: string; said_no: string | null;
  bots: { id: string; name: string }[]; payments: Payment[]; files: OrderFile[];
};

export async function call<T>(name: string, args?: object): Promise<T> {
  const { data, error } = await (await backend()).rpc(name, args);
  if (error) throw new Error(`${name} failed with code ${error.code || "none"}`);
  return data as T;
}
// Which part of the account comes first for this person, and whether its profile is filled in. "side" is what they chose when they signed in.
// Someone who only sells gets the selling part even if they left the choice on Client.
export async function myPlace(side?: string): Promise<{ page: string; ready: boolean }> {
  const [shop, seller] = await Promise.all([call<{ name: string; is_owner: boolean }>("my_business"), call<{ status: string }>("my_builder")]), sells = seller.status !== "new";
  return side === "builder" || (sells && !shop.name) ? { page: "/builder", ready: sells } : { page: "/account", ready: !!shop.name || !shop.is_owner };
}
export const myOrders = () => call<Order[]>("my_orders");

export const active = (o: Order) => o.stage < 7 && !o.closed_at;

export const code = (o: { id: number }) => `EZ-${o.id}`;
export const rs = (n: number) => "₹" + n.toLocaleString("en-IN");
export const day = (t: string) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata", ...(new Date(t).getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) });
export const names = (o: Order) => o.bots.map(b => b.name).join(", ").replace(/, ([^,]*)$/, " and $1");
export const half = (o: Order, n: 1 | 2) => n === 1 ? Math.ceil(o.price! / 2) : Math.floor(o.price! / 2);
export const paid = (o: Order, n: 1 | 2) => o.payments.find(p => p.half === n);
export const due = (o: Order): 1 | 2 | null => o.closed_at ? null : o.accepted_at && !paid(o, 1) ? 1 : o.work_accepted_at && !paid(o, 2) ? 2 : null;

// The one thing the client has to do on an order, if anything. Drives the home card, the badge and the list.
export type Todo = { title: string; text: string; button: string; href: string; short: string };
export function todo(o: Order): Todo | null {
  if (o.closed_at) return null;
  const page = `/account/orders/${o.id}`, d = due(o), file = o.files.find(f => f.asked && !f.uploaded_at);
  if (o.stage === 1 && !o.accepted_at && !o.change_asked_at) return { title: "Your quote is ready", text: `${names(o)} for ${rs(o.price!)}, ready in ${o.days} days.`, button: "See the quote", href: page, short: "Quote to accept" };
  if (o.ready_at && !o.work_accepted_at) return { title: "Your bot is ready to try", text: `Test ${names(o)}, then accept it or tell us what to fix.`, button: "Try and accept", href: page, short: "Ready for you to try" };
  if (d) return { title: d === 1 ? "Pay the first half to start" : "Pay the second half to go live", text: `${rs(half(o, d))} for ${names(o)}.`, button: "Pay now", href: "/account/payments", short: `${rs(half(o, d))} to pay` };
  if (file && o.stage < 7) return { title: "We need a file from you", text: `Send "${file.label}" so the team can carry on with ${names(o)}.`, button: "Send the file", href: "/account/files", short: "File needed" };
  return null;
}
export function status(o: Order): string {
  if (o.closed_at) return `Closed ${day(o.closed_at)}`;
  if (o.stage === 7) return o.live_at ? `Since ${day(o.live_at)}` : "Live";
  if (o.change_asked_at) return o.accepted_at ? "We are making your change" : "We are changing your quote";
  if (o.stage === 0) return "We are writing your quote";
  return o.due_on ? `Ready by ${day(o.due_on)}` : "We will confirm the date";
}
