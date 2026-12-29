import { notFound } from "next/navigation";
import { replyTicket } from "../../actions";
import { Write } from "../../client";
import { Talk } from "../../parts";
import { needPerson } from "@/lib/server";
import { call } from "@/lib/orders";

export const metadata = { title: "Your question" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await needPerson(); const { id } = await params;
  const t = (await call<{ id: number; title: string; is_open: boolean; order_id: number | null }[]>("my_tickets")).find(x => String(x.id) === id); if (!t) notFound();
  const list = await call<Parameters<typeof Talk>[0]["list"]>("my_ticket_messages", { p_ticket: t.id });
  return <><a className="back" href="/account/help">Back to help</a><h1>{t.title}</h1><p className="sub">T-{t.id}, {t.is_open ? "open" : "closed"}{t.order_id && <>, about <a href={`/account/orders/${t.order_id}`}>EZ-{t.order_id}</a></>}</p>
    <section className="narrow"><Talk list={list} />{t.is_open ? <Write action={replyTicket} id={t.id} name="ticket" label="Write a reply" /> : <p className="sub">This question is closed. <a href="/account/help">Ask a new one</a></p>}</section></>;
}
