"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { backend, origin } from "@/lib/server";
import { payLink } from "@/lib/pay";
import { safeError } from "@/lib/report";
import { putDetails, type State } from "../actions";

const read = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => { const n = Number(read(f, k)); return Number.isSafeInteger(n) && n > 0 ? n : 0; };

async function run<T = null>(name: string, args: object): Promise<{ data?: T; error?: string }> {
  const { data, error } = await (await backend()).rpc(name, args);
  if (error) return { error: safeError(name, error) };
  revalidatePath("/account", "layout");
  return { data };
}
const done = async (name: string, args: object, text = ""): Promise<State> => { const r = await run(name, args); return r.error ? { error: r.error } : { done: text }; };

export const acceptQuote = async (_: State, f: FormData) => done("accept_quote", { p_order: num(f, "order"), p_price: num(f, "price") });
export const declineQuote = async (_: State, f: FormData) => done("decline_quote", { p_order: num(f, "order"), p_price: num(f, "price"), p_cause: read(f, "cause"), p_text: read(f, "text") });
export const acceptWork = async (_: State, f: FormData) => done("accept_work", { p_order: num(f, "order") });
export const askChange = async (_: State, f: FormData) => done("ask_change", { p_order: num(f, "order"), p_text: read(f, "text") });
export const writeToTeam = async (_: State, f: FormData) => done("write_to_team", { p_order: num(f, "order"), p_text: read(f, "text") });
// Opens the payment page for the half that is due now. The amount comes from the database, never from the form.
export async function payHalf(_: State, f: FormData): Promise<State> {
  const order = num(f, "order"), r = await payLink(order);
  if (r.error) return { error: r.error };
  if (r.paid) { revalidatePath("/account", "layout"); return { done: "This is already paid. Thank you." }; }
  redirect(r.url!);
}
export const askRefund = async (_: State, f: FormData) => done("ask_refund", { p_payment: num(f, "payment"), p_amount: num(f, "amount"), p_why: read(f, "why"), p_cause: read(f, "cause") });
export async function orderAgent(_: State, f: FormData): Promise<State> {
  const r = await run<number>("place_order", { p_bots: [read(f, "bot")], p_note: read(f, "note"), p_support: f.get("support") === "on" });
  if (r.error) return { error: r.error };
  redirect(`/account/orders/${r.data}?sent=1`);
}
export const replyTicket = async (_: State, f: FormData) => done("reply_ticket", { p_ticket: num(f, "ticket"), p_text: read(f, "text") });

export async function openTicket(_: State, f: FormData): Promise<State> {
  const r = await run<number>("open_ticket", { p_title: read(f, "title"), p_text: read(f, "text"), p_order: num(f, "order") || null });
  if (r.error) return { error: r.error };
  redirect(`/account/help/${r.data}`);
}

export const saveBusiness = async (_: State, f: FormData) => done("save_business", { p_name: read(f, "name"), p_social: read(f, "social"), p_website: read(f, "website") }, "Saved.");
export async function createProfile(_: State, f: FormData): Promise<State> {
  const wrong = await putDetails(f);
  if (wrong) return { error: wrong };
  const r = await run("save_business", { p_name: read(f, "name"), p_social: read(f, "social"), p_website: read(f, "website") });
  if (r.error) return { error: r.error };
  return { go: "/" };
}
export const saveMyName = async (_: State, f: FormData) => done("save_my_name", { p_name: read(f, "name") }, "Saved.");
export const cancelMemberInvite = async (_: State, f: FormData) => done("cancel_member_invite", { p_id: read(f, "id") });
export const removeMember = async (_: State, f: FormData) => done("remove_member", { p_user: read(f, "user") });
export async function inviteMember(_: State, f: FormData): Promise<State> {
  const email = read(f, "email"), r = await run<string>("invite_member", { p_email: email });
  return r.error ? { error: r.error } : { done: `Send this link to ${email}. It works once, for 24 hours. We cannot show it again.`, link: `${await origin()}/join/${r.data}` };
}
export async function joinBusiness(_: State, f: FormData): Promise<State> {
  const r = await run("accept_member_invite", { p_token: read(f, "token") });
  if (r.error) return { error: r.error };
  (await cookies()).set("side", "client", { path: "/", httpOnly: true, sameSite: "lax", maxAge: 31536000 });
  redirect("/account");
}

// The file goes straight from the browser to private storage. We only hand out the place for it, then check it arrived.
export async function startFile(order: number, name: string, file: string | null): Promise<{ id?: string; url?: string; error?: string }> {
  const r = await run<string>("start_file", { p_order: order, p_name: String(name).slice(0, 120), p_file: file });
  if (r.error) return { error: r.error };
  const { data, error } = await (await backend()).storage.from("order-files").createSignedUploadUrl(`${order}/${r.data}`, { upsert: true });
  return error ? { error: "The file could not be sent. Please try again." } : { id: r.data, url: data.signedUrl };
}
export async function finishFile(order: number, id: string, name: string): Promise<{ error?: string }> {
  return run("finish_file", { p_order: order, p_file: id, p_name: String(name).slice(0, 120) });
}
