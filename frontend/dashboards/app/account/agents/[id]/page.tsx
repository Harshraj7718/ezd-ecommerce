import { notFound } from "next/navigation";
import { orderAgent } from "../../actions";
import { Form } from "../../../forms";
import { Listing } from "../../../listing";
import { needBuyer } from "@/lib/menu";
import type { ShopAgent } from "@/lib/builder";
import { call } from "@/lib/orders";

export const metadata = { title: "Agent" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await needBuyer(); const { id } = await params, a = (await call<ShopAgent[]>("shop_agents")).find(x => String(x.id) === id); if (!a) notFound();
  return <><a className="back" href="/account/agents">Back to all agents</a><div className="split"><Listing a={a} by={a.by} /><aside><div className="box"><h2>Order this agent</h2>{a.mine ? <p className="sub">This is your own agent, so you cannot order it.</p> : <><p className="sub">We answer with a final price and date. You pay nothing until you accept.</p>
    <Form action={orderAgent} button="Send order"><input type="hidden" name="bot" value={a.bot} /><label className="field"><span>Anything we should know? (optional)</span><textarea name="note" rows={3} maxLength={500} /></label><label className="tick"><input type="checkbox" name="support" /><span>I also want monthly support</span></label></Form></>}</div></aside></div></>;
}
