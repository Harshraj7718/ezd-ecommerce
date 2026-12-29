import type { NextRequest } from "next/server";
import { backend } from "@/lib/server";
import { clock, type Message } from "@/lib/workspace";

// New messages of one room. The database checks the person on every request.
// It does not count as using the dashboard, so a chat left open does not keep someone signed in.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams, room = q.get("room") ?? "", after = q.get("after") ?? "";
  if (!/^\d{1,15}$/.test(after) || !/^(all|p\d{1,15}|u[0-9a-f-]{36})$/.test(room)) return new Response(null, { status: 400 });
  const { data, error } = await (await backend()).rpc("read_chat", { p_room: room, p_after: Number(after) });
  if (error) return new Response(null, { status: error.code === "P0001" ? 404 : error.code === "42501" || /JWT/.test(error.message) ? 401 : 500 });
  return Response.json((data as Message[]).map(m => ({ ...m, when: clock(m.at) })), { headers: { "Cache-Control": "private, no-store" } });
}
