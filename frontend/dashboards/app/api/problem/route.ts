import type { NextRequest } from "next/server";
import { access, currentTeam } from "@/lib/server";
import { hostOf } from "@/lib/hosts";
import { tellDevelopers } from "@/lib/report";

// Errors from the browser. Only signed-in people on our own pages can send one.
export async function POST(request: NextRequest) {
  const from = request.headers.get("origin"), none = (status: number) => new Response(null, { status });
  if (!from || !URL.canParse(from) || new URL(from).host !== hostOf(request.headers)) return none(403);
  if (Number(request.headers.get("content-length") ?? 1e9) > 5000) return none(413);
  if (!await access().catch(() => null)) return none(401);
  const b = await request.json().catch(() => null), team = await currentTeam();
  if (typeof b?.message !== "string" || typeof b?.page !== "string") return none(400);
  await tellDevelopers("report_error", { p_source: "browser", p_page: `${team ? `/${team}` : ""}${b.page}`, p_message: b.message });
  return none(204);
}
