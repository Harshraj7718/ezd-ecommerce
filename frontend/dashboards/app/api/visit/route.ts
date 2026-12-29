import type { NextRequest } from "next/server";
import { hostOf } from "@/lib/hosts";
import { tellDevelopers } from "@/lib/report";

// The website sends this once a day from each browser. Only a number goes up: nothing about the person is kept.
export async function POST(request: NextRequest) {
  const from = request.headers.get("origin"), none = (status: number) => new Response(null, { status });
  if (!from || !URL.canParse(from) || new URL(from).host !== hostOf(request.headers)) return none(403);
  if (Number(request.headers.get("content-length") ?? 1e9) > 100) return none(413);
  const b = await request.json().catch(() => null);
  if (typeof b?.fresh !== "boolean") return none(400);
  return none(await tellDevelopers("count_visit", { p_fresh: b.fresh }) ? 204 : 503);
}
