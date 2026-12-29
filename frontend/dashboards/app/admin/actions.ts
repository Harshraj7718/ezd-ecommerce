"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { backend } from "@/lib/server";
import { FIELDS } from "@/lib/builder";
import { stopLinks } from "@/lib/pay";
import { safeError } from "@/lib/report";
import type { State } from "../actions";

const read = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const v = read(f, k).replace(/[,₹\s]/g, ""), n = Number(v); return v && Number.isSafeInteger(n) ? n : null; };
const flag = (f: FormData, k: string) => ({ yes: true, no: false } as Record<string, boolean>)[read(f, k)] ?? null;

async function job(name: string, args: object, done = ""): Promise<State> {
  const { error } = await (await backend()).rpc(name, args);
  if (error) return { error: safeError(name, error, "Something went wrong. Check what you typed and try again.") };
  revalidatePath("/admin", "layout"); revalidatePath("/owner", "layout");
  return { done };
}

export const sendQuote = async (_: State, f: FormData) => job("send_quote", { p_order: num(f, "order"), p_price: num(f, "price"), p_days: num(f, "days"), p_scope: read(f, "scope") }, "Quote sent.");
// Money that came another way, or a closed order: the payment link must stop working, so nobody pays twice.
const andStop = async (f: FormData, r: State) => { if (!r.error) await stopLinks(num(f, "order")); return r; };
export const recordPayment = async (_: State, f: FormData) => andStop(f, await job("record_payment", { p_order: num(f, "order"), p_half: num(f, "half"), p_method: read(f, "method") }));
export const moveOrder = async (_: State, f: FormData) => job("move_order", { p_order: num(f, "order"), p_from: num(f, "from"), p_to: num(f, "to") });
export const markReady = async (_: State, f: FormData) => job("mark_ready", { p_order: num(f, "order"), p_url: read(f, "url") });
export const setTeam = async (_: State, f: FormData) => job("set_order_team", { p_order: num(f, "order"), p_team: read(f, "team"), p_due: read(f, "due") || null }, "Saved.");
export const replyOrder = async (_: State, f: FormData) => job("reply_order", { p_order: num(f, "order"), p_text: read(f, "text") });
export const askFile = async (_: State, f: FormData) => job("ask_file", { p_order: num(f, "order"), p_label: read(f, "label") });
export const dropFileAsk = async (_: State, f: FormData) => job("drop_file_ask", { p_order: num(f, "order"), p_file: read(f, "file") });
export const closeOrder = async (_: State, f: FormData) => andStop(f, await job("close_order", { p_order: num(f, "order"), p_reason: read(f, "reason") }));
export const answerTicket = async (_: State, f: FormData) => job("answer_ticket", { p_ticket: num(f, "ticket"), p_text: read(f, "text") });
export const setTicket = async (_: State, f: FormData) => job("set_ticket", { p_ticket: num(f, "ticket"), p_open: flag(f, "open"), p_urgent: flag(f, "urgent") });
export const returnRefund = async (_: State, f: FormData) => job("decide_refund", { p_refund: num(f, "refund"), p_yes: true, p_answer: read(f, "answer") });
export const declineRefund = async (_: State, f: FormData) => job("decide_refund", { p_refund: num(f, "refund"), p_yes: false, p_answer: read(f, "answer") });
export async function decideAgent(_: State, f: FormData): Promise<State> {
  const comments = Object.fromEntries([...f].filter(([k, v]) => k.startsWith("c-") && String(v).trim()).map(([k, v]) => [k.slice(2), String(v)]));
  const r = await job("decide_agent", { p_agent: num(f, "agent"), p_version: num(f, "version"), p_decision: read(f, "decision"), p_checks: f.getAll("check").map(String), p_comments: comments, p_text: read(f, "text") });
  if (r.error) return r;
  redirect("/builders");
}
export async function decideBuilder(_: State, f: FormData): Promise<State> {
  const r = await job("decide_builder", { p_user: read(f, "user"), p_decision: read(f, "decision"), p_text: read(f, "text") });
  if (r.error) return r;
  redirect("/builders");
}
export const checkBank = async (_: State, f: FormData) => job("check_bank", { p_user: read(f, "user"), p_last: read(f, "last") });
export const preparePayout = async (_: State, f: FormData) => job("prepare_payout", { p_builder: read(f, "user"), p_amount: num(f, "amount") });
export const payPayout = async (_: State, f: FormData) => job("decide_payout", { p_payout: num(f, "payout"), p_yes: true, p_text: read(f, "text") });
export const stopPayout = async (_: State, f: FormData) => job("decide_payout", { p_payout: num(f, "payout"), p_yes: false, p_text: read(f, "text") });
export async function saveShopAgent(_: State, f: FormData): Promise<State> {
  const bot = read(f, "bot"), r = await job("save_shop_agent", { p_data: Object.fromEntries(FIELDS.map(x => [x.key, read(f, x.key)])), p_bot: bot || null }, "Saved. Agent buyers see it like this now.");
  if (r.error || bot) return r;
  redirect("/shop");
}
export const setSale = async (_: State, f: FormData) => job("set_bot_sale", { p_bot: read(f, "bot"), p_on: flag(f, "on") });
