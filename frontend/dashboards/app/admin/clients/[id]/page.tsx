import { notFound } from "next/navigation";
import { OrderLine, TicketLine, adminPage } from "../../parts";
import { call, day, rs } from "@/lib/orders";
import type { Client } from "@/lib/admin";

export const metadata = { title: "Agent buyer" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return adminPage("clients", async d => {
    const c = (await call<Client[]>("team_clients")).find(x => x.id === id); if (!c) notFound();
    const orders = d.orders.filter(o => o.business_id === id), tickets = d.tickets.filter(t => t.business_id === id);
    return <><a className="back" href="/clients">Back to buyers</a><h1>{c.name}</h1><p className="sub">Buyer since {day(c.since)}. {rs(c.paid)} paid.</p><div className="split"><div>
      {d.can("orders") && <section><h2>Orders</h2>{orders.length ? <ul className="rows">{orders.map(o => <OrderLine key={o.id} o={o} />)}</ul> : <p className="empty">No orders yet.</p>}</section>}{d.can("support") && <section><h2>Tickets</h2>{tickets.length ? <ul className="rows">{tickets.map(t => <TicketLine key={t.id} t={t} />)}</ul> : <p className="empty">No tickets.</p>}</section>}</div>
      <aside><div className="box"><h2>People</h2><ul className="mini">{c.people.map(p => <li key={p.email}><b>{p.name}</b><small>{p.is_owner ? "Owner" : "Staff"}, {p.email}</small></li>)}</ul></div><div className="box"><h2>Online</h2><dl><dt>Social media</dt><dd>{c.social ? <a href={c.social} target="_blank" rel="noopener noreferrer nofollow">{c.social}</a> : "Not given"}</dd><dt>Website</dt><dd>{c.website ? <a href={c.website} target="_blank" rel="noopener noreferrer nofollow">{c.website}</a> : "Not given"}</dd></dl></div></aside></div></>;
  });
}
