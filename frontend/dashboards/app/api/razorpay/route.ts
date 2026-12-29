import type { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { payReady, settle } from "@/lib/pay";

const say = (status: number) => new Response(null, { status });
// Razorpay calls this when a link is paid, so the money is recorded even if the client closes the page.
export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET, sent = request.headers.get("x-razorpay-signature") ?? "";
  if (!payReady || !secret) return say(503);
  const body = await request.text(), right = createHmac("sha256", secret).update(body).digest("hex");
  if (sent.length !== right.length || !timingSafeEqual(Buffer.from(sent), Buffer.from(right))) return say(401);
  let link: unknown; try { link = JSON.parse(body)?.payload?.payment_link?.entity?.id; } catch { return say(400); }
  if (typeof link !== "string" || !/^plink_[A-Za-z0-9]{6,40}$/.test(link)) return say(204);
  // An error makes Razorpay try again later.
  try { await settle(link); } catch { return say(500); }
  return say(204);
}
