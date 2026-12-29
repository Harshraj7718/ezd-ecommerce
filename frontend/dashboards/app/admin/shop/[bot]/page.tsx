import { notFound } from "next/navigation";
import { saveShopAgent } from "../../actions";
import { adminPage } from "../../parts";
import { shopBots } from "../bots";
import { AgentFields } from "../../../builder/client";
import { Form } from "../../../forms";
import { Listing } from "../../../listing";

export const metadata = { title: "Edit an agent" };
export default async function Page({ params }: { params: Promise<{ bot: string }> }) {
  const { bot } = await params;
  return adminPage("shop", async () => {
    const b = (await shopBots()).find(x => x.id === bot); if (!b?.listing) notFound();
    return <><a className="back" href="/shop">Back to the shop</a><h1>{b.name}</h1><p className="sub">{b.hidden ? "It is off sale, so agent buyers do not see it." : "It is on sale. Changes show at once. Orders already placed keep their price."}</p>
      <Form action={saveShopAgent} button="Save" className="form short" keep><input type="hidden" name="bot" value={b.id} /><AgentFields draft={b.listing} /></Form>
      <section><h2>What agent buyers see</h2><Listing a={b.listing} by="EzyDhandha" /></section></>;
  });
}
