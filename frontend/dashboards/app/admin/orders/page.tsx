import { OrderLine, adminPage } from "../parts";
import { code, names } from "@/lib/orders";
import { late, needsFix, needsQuote, open, type TeamOrder } from "@/lib/admin";

const SHOW: [string, string, (o: TeamOrder) => boolean][] = [["", "In progress", open], ["quote", "Quotes to send", needsQuote], ["late", "Late", late], ["fix", "Changes asked", needsFix], ["live", "Live", o => o.stage === 7], ["closed", "Closed", o => !!o.closed_at]];
export const metadata = { title: "Orders" };
export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string; q?: string }> }) {
  const { show = "", q = "" } = await searchParams, pick = SHOW.find(s => s[0] === show) ?? SHOW[0], word = String(q).trim().toLowerCase();
  return adminPage("orders", ({ orders }) => {
    // A search looks through every order, whatever filter is on.
    const list = word ? orders.filter(o => [code(o), o.business, o.client, o.email, names(o)].join(" ").toLowerCase().includes(word)) : orders.filter(pick[2]);
    return <><h1>Orders</h1><form className="find" role="search"><input type="search" name="q" defaultValue={q} aria-label="Search orders" placeholder="Order number, business or bot" /><button className="btn">Search</button></form>
      <nav className="chips" aria-label="Filter">{SHOW.map(([key, name, test]) => <a key={key} href={key ? `/orders?show=${key}` : "/orders"} aria-current={!word && key === pick[0] ? "true" : undefined}>{name} {orders.filter(test).length}</a>)}</nav>
      {list.length ? <ul className="rows">{list.map(o => <OrderLine key={o.id} o={o} />)}</ul> : <p className="empty">{word ? `Nothing found for "${q}".` : "No orders here."}</p>}</>;
  });
}
