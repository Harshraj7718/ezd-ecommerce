import { NextResponse } from "next/server";
import { backend } from "@/lib/server";

// A builder's identity paper, for admins only. The file store checks the role. Always a download, for one minute.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, bucket = (await backend()).storage.from("builder-papers");
  if (!/^[0-9a-f-]{36}$/.test(id)) return new NextResponse("This file was not found.", { status: 404 });
  const { data: info } = await bucket.info(`${id}/identity`), end = { "application/pdf": "pdf", "image/png": "png" }[info?.contentType ?? ""] ?? "jpg";
  const { data } = await bucket.createSignedUrl(`${id}/identity`, 60, { download: `identity-paper.${end}` });
  return data ? NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } }) : new NextResponse("This file was not found.", { status: 404 });
}
