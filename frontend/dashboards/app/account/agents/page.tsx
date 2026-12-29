import { Pic } from "../parts";
import { needBuyer } from "@/lib/menu";
import { BUSINESS, type ShopAgent } from "@/lib/builder";
import { call, rs } from "@/lib/orders";

export const metadata = { title: "More agents" };
export default async function Page() {
  await needBuyer(); const list = await call<ShopAgent[]>("shop_agents");
  return <><h1>More agents</h1><p className="sub">Made by our own team, or by outside sellers and checked by us. You order and pay through EzyDhandha.</p>
    <section>{list.length ? <ul className="rows">{list.map(a => <li key={a.id}><a className="order" href={`/account/agents/${a.id}`}><span className="id"><Pic id={a.bot} /><span><b>{a.name}</b><small>{a.line}</small></span></span><span>{BUSINESS[a.business]}</span><span>About {rs(a.price)}<small>By {a.by}</small></span></a></li>)}</ul> : <p className="empty">No more agents yet. <a href="/bots/">See our own bots</a></p>}</section></>;
}
