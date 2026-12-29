// Shared by the builder form, the admin check and the page clients see. The database has the same fields and limits.
export type Content = { name: string; business: string; line: string; what: string; demo: string; before: string; after: string; need: string; tools: string; data: string; fails: string; price: number; days: number; running: number };
export type Key = keyof Content;
export const BUSINESS: Record<string, string> = { any: "Any business", shop: "Online shops", restaurant: "Restaurants", clinic: "Clinics", realestate: "Real estate", salon: "Salons and gyms", coaching: "Coaching and tuition" };

type Field = { key: Key; label: string; hint?: string; max?: number; rows?: number; low?: number; high?: number };
export const GROUPS: { title: string; fields: Field[] }[] = [
  { title: "What it is", fields: [{ key: "name", label: "Name", max: 60 }, { key: "business", label: "Made for" }, { key: "line", label: "One short line", hint: "What it does, in one sentence.", max: 140 }, { key: "what", label: "What it does", max: 1000, rows: 5 },
    { key: "demo", label: "Demo link", hint: "A page where anyone can try it. Must start with https://", max: 500 }] },
  { title: "What changes for the buyer", fields: [{ key: "before", label: "Before", hint: "How the work goes without it.", max: 300, rows: 2 }, { key: "after", label: "After", max: 300, rows: 2 }, { key: "need", label: "What the buyer must give you", hint: "For example a menu, a price list or access to a tool.", max: 500, rows: 3 }] },
  { title: "How it works", fields: [{ key: "tools", label: "Tools it connects to", max: 300, rows: 2 }, { key: "data", label: "Data it reads", max: 500, rows: 2 }, { key: "fails", label: "What happens when it fails", hint: "How the buyer keeps working, and how to switch it off.", max: 500, rows: 3 }] },
  { title: "Price", fields: [{ key: "price", label: "Suggested price in rupees", hint: "The admin confirms the final price in the quote.", low: 500, high: 10000000 }, { key: "days", label: "Days to deliver", low: 1, high: 365 }, { key: "running", label: "Running cost each month in rupees", hint: "What the buyer pays for messages, hosting or AI use. Enter 0 if there is none.", low: 0, high: 1000000 }] }
];
export const FIELDS = GROUPS.flatMap(g => g.fields);
export const CHECKS: [string, string][] = [["demo", "The demo matches what the listing says"], ["tested", "It works with sample data"], ["asks", "It asks before money or big steps"], ["says_ai", "It says it is an AI when a person asks"], ["data", "It reads only the data it needs"],
  ["off_switch", "It has an off switch and a safe way to fail"], ["cost", "Running cost and price make sense"], ["honest", "No copied names, photos or false claims"]];
export const show = (key: Key, v: string | number | undefined) => v === undefined || v === "" ? "" : key === "business" ? BUSINESS[v] : key === "price" || key === "running" ? "₹" + Number(v).toLocaleString("en-IN") : String(v);

export type Appeal = { body: string; status: "sent" | "opened" | "declined"; answer: string; sent_at: string };
export type WorkFile = { id: string; name: string; size: number };
export type MyBuilder = { files: WorkFile[]; linkedin?: string; country?: string; id_kind?: string; applications_open: boolean; appeal: Appeal | null; id: string; open: boolean; has_paper: boolean; commission: number; payout_days: number; status: "new" | "draft" | "sent" | "changes" | "approved" | "rejected"; name?: string; about?: string; past_work?: string; portfolio?: string; github?: string; legal_name?: string; id_number?: string; bank_name?: string; bank_last?: string; bank_code?: string; bank_ok?: boolean; answer?: string; sent_at?: string };
export type MyAgent = { appeal: Appeal | null; id: number; status: "draft" | "sent" | "changes" | "approved" | "rejected"; draft: Partial<Content>; is_live: boolean; edited: boolean; paused: boolean; hidden: boolean; comments: Partial<Record<Key, string>>; answer: string; sent_at: string | null; live_at: string | null; orders: number; sold: number; earned: number };
export type ShopAgent = Content & { id: number | string; bot: string; by: string; ours: boolean; mine: boolean };
export type Sale = { order_id: number; agent: string; business: string | null; stage: number; closed: boolean; placed_at: string; price: number | null; refunded: number; rate: number; commission: number | null; share: number | null; ready_on: string | null; on_hold: boolean; listed: number; paid_out: number; owed: number };

// What the builder sees first: is it on sale, and is something waiting?
export function agentStatus(a: MyAgent): { on: string; next: string; hot: boolean } {
  const on = a.status === "rejected" ? "Not accepted" : !a.is_live ? { draft: "Draft", sent: "In review", changes: "Changes needed", approved: "Live" }[a.status] : a.hidden ? "Stopped by an admin" : a.paused ? "Paused" : "Live";
  const next = a.status === "changes" ? "Read the comments and send it again" : a.status === "sent" ? (a.is_live ? "Update in review" : "We answer in up to 3 working days") : a.is_live && a.edited ? "You have changes you did not send" : a.status === "draft" ? "Finish it and send it" : a.status === "rejected" ? a.answer : "";
  return { on, next, hot: a.status === "changes" };
}
