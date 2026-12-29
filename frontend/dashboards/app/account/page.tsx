import { redirect } from "next/navigation";
import { Home, ShopSide } from "../home";
import { Hero, Kinds } from "../parts";
import { Overview } from "./overview";
import { OrderRow, Pic } from "./parts";
import { needBuyer } from "@/lib/menu";
import { settleMine } from "@/lib/pay";
import { active as isActive, call, day, myOrders, names, todo } from "@/lib/orders";

export const metadata = { title: "Your account" };
// Agents from builders have no photo of their own yet
const photo = (id: string) => id.startsWith("ag-") ? "whatsapp-sales" : id;
export default async function Page() {
  const { me } = await needBuyer(); await settleMine();
  const orders = await myOrders(), waiting = orders.filter(todo), next = waiting[0] && todo(waiting[0])!;
  // A new client creates a profile first.
  if (!orders.length) { const b = await call<{ name: string; is_owner: boolean }>("my_business"); if (b.is_owner && !b.name) redirect("/sign-up/profile"); }
  const active = orders.filter(isActive), live = orders.filter(o => o.stage === 7);
  const side = <ShopSide links={[["Find a bot", "See every agent", "/bots/", "M10.500 3.500a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5"], ["Your orders", "Steps, quotes and messages", "/account/orders", "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"], ["Payments", "What is paid and what is due", "/account/payments", "M2 6h20v12H2zM2 10h20M6 15h4"], ["Ask for help", "Our team answers here", "/account/help", "M4 4h16v12H9l-5 4zM8 8h8M8 12h5"]]} />;
  return <>{next ? <Hero name={me.name} title={next.title} text={next.text} pic={photo(waiting[0].bots[0].id)}><a className="btn main" href={next.href}>{next.button}</a>{waiting.length > 1 && <a className="btn" href="/account/orders">{waiting.length - 1} more to do</a>}</Hero>
      : orders.length ? <Hero name={me.name} title="Nothing to do right now" text="When we need something from you, it shows up here." pic={photo(orders[0].bots[0].id)}><a className="btn main" href="/account/orders">See your orders</a></Hero>
      : <Hero name={me.name} title="Choose your first bot" text="Watch a short demo, add the bots you want and send your order. We answer with a price and a date." pic="whatsapp-sales"><a className="btn main" href="/bots/">See all bots</a></Hero>}
    {orders.length > 0 && <Overview orders={orders} side={side}>
    {active.length > 0 && <section><h2>Orders in progress</h2><ul className="rows">{active.map(o => <OrderRow key={o.id} o={o} />)}</ul></section>}
    {live.length > 0 && <section><h2>Your live bots</h2><ul className="rows">{live.map(o => <li key={o.id}><span className="id"><Pic id={o.bots[0].id} /><span><b>{names(o)}</b><small>{o.live_at && `Live since ${day(o.live_at)}`}</small></span></span><a className="btn" href={`/account/help?order=${o.id}`}>Get help</a></li>)}</ul></section>}</Overview>}
    {orders.length ? <Kinds title="Find more bots" /> : <Home side={side}><Kinds title="Bots for your business" /></Home>}</>;
}
