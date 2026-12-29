import type { NextRequest } from "next/server";
import { backend } from "@/lib/server";
import { hostOf } from "@/lib/hosts";

// The account menu, on the website and on the account pages, sends its Sign out button here.
export async function POST(request: NextRequest) {
  const from = request.headers.get("origin");
  if (!from || !URL.canParse(from) || new URL(from).host !== hostOf(request.headers)) return new Response("Please sign out from the EzyDhandha website.", { status: 403 });
  await (await backend()).auth.signOut({ scope: "local" });
  return new Response(null, { status: 303, headers: { Location: "/", "Cache-Control": "no-store" } });
}
