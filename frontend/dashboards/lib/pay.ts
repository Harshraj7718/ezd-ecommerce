import "server-only";
import { randomBytes } from "node:crypto";
import { backend, origin } from "./server";
import { safeError, tellDevelopers } from "./report";
import { call, code } from "./orders";

// The live website takes live keys only and every other copy takes test keys only, so test money can never open a real order.
const live = process.env.VERCEL_ENV === "production", { RAZORPAY_KEY_ID: id = "", RAZORPAY_KEY_SECRET: secret = "", PAY_KEY: key = "" } = process.env;
export const payReady = id.startsWith(live ? "rzp_live_" : "rzp_test_") && !!secret && !!key;
export const payTest = !live;
// The tests answer in place of Razorpay. The live website always talks to the real one.
const API = !live && process.env.RAZORPAY_API || "https://api.razorpay.com";

type Link = { id: string; status: string; currency: string; amount_paid: number; short_url: string; payments?: { payment_id: string; method: string; status: string }[] | null };
class Refused extends Error { constructor(public status: number) { super(`Razorpay answered ${status}`); } }
async function razorpay(path: string, body?: object): Promise<Link> {
  const r = await fetch(`${API}/v1/payment_links${path}`, { method: body ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  if (!r.ok) throw new Refused(r.status);
  return r.json();
}
// Tells the database what Razorpay said. It checks our key, so nobody else can say that money arrived.
async function record<T>(name: string, args: object): Promise<T> {
  const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/${name}`, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/json", apikey: process.env.SUPABASE_PUBLISHABLE_KEY! }, body: JSON.stringify({ p_key: key, ...args }) });
  if (!r.ok) throw new Error(`${name} answered ${r.status}`);
  return r.json();
}
const failed = (what: string, e: unknown) => tellDevelopers("report_error", { p_source: "action", p_page: what, p_message: e instanceof Error ? e.message : "Unknown payment error" });

// Asks Razorpay itself how a link went. What a browser or an address says is never trusted.
export async function settle(link: string): Promise<string> {
  let l: Link;
  try { l = await razorpay(`/${link}`); }
  catch (e) { if (e instanceof Refused && (e.status === 400 || e.status === 404)) return record("finish_pay_link", { p_id: link, p_paid: false }); throw e; }
  if (l.status === "paid" && l.currency === "INR") {
    const p = l.payments?.find(x => x.status === "captured") ?? l.payments?.[0];
    return record("finish_pay_link", { p_id: link, p_paid: true, p_amount: l.amount_paid / 100, p_ref: p?.payment_id ?? "", p_method: p?.method ?? "" });
  }
  if (l.status === "cancelled" || l.status === "expired") return record("finish_pay_link", { p_id: link, p_paid: false });
  return "open";
}
// Called before a page shows money, for links that were opened and not finished. A problem here never breaks the page.
export async function settleMine(): Promise<void> {
  if (!payReady) return;
  try { await Promise.all((await call<string[]>("my_pay_links")).map(settle)); } catch (e) { await failed("settle", e); }
}
// After the team records money by hand or closes an order, its open links must stop working.
export async function stopLinks(order: number | null): Promise<void> {
  if (!payReady || !order) return;
  try { for (const l of await record<string[]>("order_pay_links", { p_order: order })) { await razorpay(`/${l}/cancel`, {}).catch(() => {}); await settle(l); } } catch (e) { await failed("stop_links", e); }
}

export async function payLink(order: number): Promise<{ url?: string; paid?: boolean; error?: string }> {
  if (!payReady) return { error: "Online payment is not open yet. Write to the team in this order." };
  try {
    const due = async () => (await backend()).rpc("pay_due", { p_order: order });
    let { data, error } = await due(); if (error) return { error: safeError("pay_due", error) };
    if (data.link) {
      const state = await settle(data.link); if (state === "paid") return { paid: true };
      if (state === "open") return { url: (await razorpay(`/${data.link}`)).short_url };
      ({ data, error } = await due()); if (error) return { error: safeError("pay_due", error) };
    }
    // No name, email or phone goes to Razorpay from here. The person who pays types their own.
    const l = await razorpay("", { amount: data.amount * 100, currency: "INR", accept_partial: false, description: `${code({ id: order })}, ${data.half === 1 ? "first" : "second"} half`, reference_id: `EZ-${order}-${data.half}-${randomBytes(5).toString("hex")}`,
      notify: { sms: false, email: false }, reminder_enable: false, callback_url: `${await origin()}/account/orders/${order}`, callback_method: "get" });
    const kept = await record<{ id: string; url: string }>("keep_pay_link", { p_order: order, p_half: data.half, p_amount: data.amount, p_id: l.id, p_url: l.short_url, p_test: !live });
    if (kept.id !== l.id) await razorpay(`/${l.id}/cancel`, {}).catch(() => {});
    return { url: kept.url };
  } catch (e) {
    await failed("pay_link", e);
    return { error: e instanceof Refused && e.status === 401 ? "Razorpay did not accept our keys. Please write to the team in this order." : "The payment page did not open. Please try again in a minute." };
  }
}
