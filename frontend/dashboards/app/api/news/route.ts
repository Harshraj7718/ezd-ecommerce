import type { NextRequest } from "next/server";
import { access, backend } from "@/lib/server";
import { hostOf } from "@/lib/hosts";
import { isSeller } from "@/lib/menu";
import { myNews } from "@/lib/news";
import { safeError } from "@/lib/report";

const no = (status: number) => new Response(null, { status });
export async function GET() {
  return await access() ? Response.json(await myNews(), { headers: { "Cache-Control": "private, no-store" } }) : no(401);
}
// Opening the bell marks what it shows as read.
export async function POST(request: NextRequest) {
  const from = request.headers.get("origin");
  if (!from || !URL.canParse(from) || new URL(from).host !== hostOf(request.headers)) return no(403);
  const b = await request.json().catch(() => null);
  if (!Number.isSafeInteger(b?.upto) || b.upto < 1) return no(400);
  if (!await access()) return no(401);
  const { error } = await (await backend()).rpc("read_notifications", { p_upto: b.upto, p_seller: await isSeller() });
  if (error) { safeError("read_notifications", error); return no(500); }
  return no(204);
}
