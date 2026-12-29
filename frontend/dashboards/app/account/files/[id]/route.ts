import { NextResponse } from "next/server";
import { backend } from "@/lib/server";
import { myOrders } from "@/lib/orders";

// Always a download, never opened as a page. The link works for one minute.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, db = await backend(), gone = new NextResponse("This file was not found.", { status: 404 });
  const orders = await myOrders().catch(() => []), o = orders.find(x => x.files.some(f => f.id === id && f.uploaded_at)), f = o?.files.find(x => x.id === id);
  if (!o || !f) return gone;
  const { data } = await db.storage.from("order-files").createSignedUrl(`${o.id}/${f.id}`, 60, { download: f.file_name! });
  return data ? NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } }) : gone;
}
