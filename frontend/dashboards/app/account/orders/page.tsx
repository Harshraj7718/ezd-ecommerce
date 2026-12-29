import { OrderRow } from "../parts";
import { needBuyer } from "@/lib/menu";
import { myOrders } from "@/lib/orders";

export const metadata = { title: "My orders" };
export default async function Page() {
  await needBuyer(); const orders = await myOrders();
  return <><div className="head"><h1>My orders</h1><div className="btns"><a className="btn" href="/bots/">Add a bot</a><a className="btn" href="/account/agents">More agents</a></div></div>
    {orders.length ? <ul className="rows">{orders.map(o => <OrderRow key={o.id} o={o} />)}</ul> : <p className="empty">No orders yet. <a href="/bots/">See all bots</a></p>}</>;
}
