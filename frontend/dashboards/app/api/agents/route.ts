import { backend } from "@/lib/server";
import { safeError } from "@/lib/report";

// Agents an admin added to the shop. The website shows them under All bots, also to people who are not signed in.
export async function GET() {
  const { data, error } = await (await backend()).rpc("website_agents");
  if (error) { safeError("website_agents", error); return new Response(null, { status: 500 }); }
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}
