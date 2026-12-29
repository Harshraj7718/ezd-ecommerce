import { NextResponse } from "next/server";
import { backend } from "./server";

// A builder's portfolio file, for the team. The file store checks the role. Always a download, for one minute.
export async function workFile(_: Request, { params }: { params: Promise<{ user: string; id: string }> }) {
  const { user, id } = await params, gone = new NextResponse("This file was not found.", { status: 404 }), uuid = /^[0-9a-f-]{36}$/;
  if (!uuid.test(user) || !uuid.test(id)) return gone;
  const db = await backend(), { data: builders } = await db.rpc("team_builders"), name = builders?.find((b: { id: string }) => b.id === user)?.files.find((f: { id: string }) => f.id === id)?.name;
  if (!name) return gone;
  const { data } = await db.storage.from("builder-work").createSignedUrl(`${user}/${id}`, 60, { download: name });
  return data ? NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } }) : gone;
}
