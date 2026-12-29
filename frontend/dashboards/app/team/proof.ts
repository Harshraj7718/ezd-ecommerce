import { NextResponse } from "next/server";
import { backend } from "@/lib/server";

// Shows a screenshot to the team. The file store checks the role again. The address works for one minute.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, gone = new NextResponse("This screenshot was not found.", { status: 404 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return gone;
  const db = await backend(), { data: place } = await db.rpc("proof_place", { p_proof: id });
  const { data } = place ? await db.storage.from("work-proof").createSignedUrl(place, 60) : { data: null };
  return data ? NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, no-store" } }) : gone;
}
