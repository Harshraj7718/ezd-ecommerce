import type { NextRequest } from "next/server";
import { access, backend } from "@/lib/server";
import { hostOf } from "@/lib/hosts";
import { isSeller } from "@/lib/menu";
import { safeError } from "@/lib/report";

// The order page of the website sends the chosen bots here.
export async function POST(request: NextRequest) {
  const from = request.headers.get("origin"), say = (error: string, status: number) => Response.json({ error }, { status });
  if (!from || !URL.canParse(from) || new URL(from).host !== hostOf(request.headers)) return say("Please send your order from the EzyDhandha website.", 403);
  const b = await request.json().catch(() => null), text = (v: unknown) => typeof v === "string" ? v : "";
  if (!b || !Array.isArray(b.bots) || b.bots.length > 50 || !b.bots.every((x: unknown) => typeof x === "string")) return say("Add a bot to your order first.", 400);
  if (!await access()) return say("Please sign in first.", 401);
  if (await isSeller()) return say("This is an agent seller account. Sign in with an agent buyer account to order.", 403);
  const { data, error } = await (await backend()).rpc("place_order", { p_bots: b.bots, p_note: text(b.note), p_business: text(b.business), p_support: b.support === true });
  if (error) return error.code === "P0001" ? say(error.message, 400) : error.code === "42501" ? say("Please sign in first.", 401) : say(safeError("place_order", error), 500);
  return Response.json({ id: data });
}
