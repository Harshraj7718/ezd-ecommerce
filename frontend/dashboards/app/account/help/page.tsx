import { openTicket } from "../actions";
import { Form } from "../../forms";
import { PAGES } from "../../company/text";
import type { Contact } from "../../company/contact/page";
import { needPerson } from "@/lib/server";
import { isSeller } from "@/lib/menu";
import { call, code, day, myOrders, names } from "@/lib/orders";

type Ticket = { id: number; title: string; is_open: boolean; opened_at: string; answered: boolean };
export const metadata = { title: "Help" };
export default async function Page({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  await needPerson(); const [contact, tickets, orders, { order }] = await Promise.all([call<Contact>("contact_details"), call<Ticket[]>("my_tickets"), isSeller().then(s => s ? [] : myOrders()), searchParams]);
  return <><h1>Help</h1><div className="split"><div><section><h2>Your questions</h2>{tickets.length ? <ul className="rows">{tickets.map(t => <li key={t.id}><span><b><a href={`/account/help/${t.id}`}>{t.title}</a></b><small>T-{t.id}, {day(t.opened_at)}</small></span><span className={t.is_open && t.answered ? "hot" : "mute"}>{!t.is_open ? "Closed" : t.answered ? "Answered" : "Waiting for us"}</span></li>)}</ul> : <p className="empty">You have not asked anything yet.</p>}</section>
      <section><h2>About EzyDhandha</h2><ul className="rows">{PAGES.map(([name, href, text]) => <li key={href}><span><b><a href={href}>{name}</a></b><small>{text}</small></span></li>)}{contact.email && <li><span><b><a href={`mailto:${contact.email}`}>{contact.email}</a></b><small>Email us</small></span></li>}</ul></section></div>
    <aside><div className="box"><h2>Ask a new question</h2><Form action={openTicket} button="Send question"><label className="field"><span>What is it about?</span><input name="title" maxLength={80} required /></label>
      {orders.length > 0 && <label className="field"><span>Which order? (optional)</span><select name="order" defaultValue={orders.some(o => String(o.id) === order) ? order : ""}><option value="">None</option>{orders.map(o => <option key={o.id} value={o.id}>{code(o)}, {names(o)}</option>)}</select></label>}
      <label className="field"><span>Tell us more</span><textarea name="text" maxLength={1000} rows={4} required /></label></Form></div></aside></div></>;
}
