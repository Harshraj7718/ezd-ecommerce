import { NextResponse } from "next/server";
import { backend } from "@/lib/server";
import { teamOrders } from "@/lib/admin";

// A download for the team. The database and the file store both check the admin role again.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, gone = new NextResponse("This file was not found.", { status: 404 });
  const o = (await teamOrders().catch(() => [])).find(x => x.files.some(f => f.id === id && f.uploaded_at)), f = o?.files.find(x => x.id === id);
  if (!o || !f) return gone;
  const { data } = await (await backend()).storage.from("order-files").createSignedUrl(`${o.id}/${f.id}`, 60, { download: f.file_name! });
  return data ? NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } }) : gone;
}
