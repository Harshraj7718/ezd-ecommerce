import { setSale } from "../actions";
import { adminPage } from "../parts";
import { Bars, Stack, many } from "../../charts";
import { RowButton } from "../../forms";
import { shopBots, type Bot } from "./bots";
import { rs } from "@/lib/orders";

export const metadata = { title: "Shop" };
const from = (b: Bot) => b.seller ? `By ${b.seller}` : b.listing ? "Added by our team" : "Ready-made";
const List = ({ title, list, on }: { title: string; list: Bot[]; on: boolean }) => <section><h2>{title}, {list.length}</h2>{list.length ? <ul className="rows">{list.map(b => <li key={b.id}><span><b>{b.name}</b><small>{from(b)}. {many(b.orders, "order")}{b.listing && `, about ${rs(b.listing.price)}`}</small></span>
  <span className="btns">{b.listing && <a className="btn" href={`/shop/${b.id}`}>Edit</a>}<RowButton action={setSale} label={on ? "Take off sale" : "Put on sale"} ask={on ? `Stop new orders for ${b.name}? Orders already placed go on.` : undefined} values={{ bot: b.id, on: on ? "no" : "yes" }} /></span></li>)}</ul> : <p className="empty">None.</p>}</section>;
export default () => adminPage("shop", async () => {
  // Our own additions first: they are the ones that can be edited here
  const bots = (await shopBots()).sort((a, b) => Number(!!b.listing) - Number(!!a.listing)), on = bots.filter(b => !b.hidden), sold = bots.filter(b => b.orders).sort((a, b) => b.orders - a.orders).slice(0, 8);
  return <><div className="head"><div><h1>Shop</h1><p className="sub">An agent that is off sale cannot be ordered.</p></div><a className="btn main" href="/shop/new">Add an agent</a></div>
    <div className="charts"><Stack title="Agents on sale" groups={[["Ready-made", "They have a demo on the website"], ["Added by our team", "Added here, also under All bots"], ["From agent sellers", "Checked under Agent sellers"]]} count={[on.filter(b => !b.seller && !b.listing).length, on.filter(b => b.listing).length, on.filter(b => b.seller).length]} one="agent" />
      <Bars title="Most ordered" list={sold.map(b => ({ key: b.id, name: b.name, n: b.orders, text: many(b.orders, "order") }))} empty="No orders yet." /></div>
    <List title="On sale" list={on} on /><List title="Off sale" list={bots.filter(b => b.hidden)} on={false} /></>;
});
