import { notFound } from "next/navigation";
import { myAgents, myBuilder } from "../../../parts";
import { Listing } from "../../../../listing";
import { needSeller } from "@/lib/menu";

export const metadata = { title: "Preview" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await needSeller(); const { id } = await params, b = await myBuilder(), a = b.open && (await myAgents()).find(x => String(x.id) === id); if (!a) notFound();
  return <><a className="back" href={`/builder/agents/${a.id}`}>Back to editing</a><h1>Preview</h1><p className="sub">This is how buyers will see it.</p><section><Listing a={a.draft} by={b.name!} /></section></>;
}
