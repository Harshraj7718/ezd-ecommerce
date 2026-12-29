import { notFound } from "next/navigation";
import { answerTicket, setTicket } from "../../actions";
import { adminPage } from "../../parts";
import { Write } from "../../../account/client";
import { Talk } from "../../../account/parts";
import { RowButton } from "../../../forms";
import { call } from "@/lib/orders";

export const metadata = { title: "Ticket" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return adminPage("tickets", async ({ tickets, can }) => {
    const t = tickets.find(x => String(x.id) === id); if (!t) notFound();
    const talk = await call<Parameters<typeof Talk>[0]["list"]>("team_ticket_messages", { p_ticket: t.id }), ticket = String(t.id);
    return <><a className="back" href="/tickets">Back to tickets</a><div className="head"><div><h1>{t.title}</h1><p className="sub">T-{t.id} from {t.client ?? "a closed account"}, <a href={`/clients/${t.business_id}`}>{t.business}</a>{t.order_id && <>, about {can("orders") ? <a href={`/orders/${t.order_id}`}>EZ-{t.order_id}</a> : `EZ-${t.order_id}`}</>}. {t.is_open ? (t.urgent ? "Urgent." : "Open.") : "Closed."}</p></div>
      <div className="btns">{t.is_open && <RowButton action={setTicket} label={t.urgent ? "Not urgent" : "Mark urgent"} values={{ ticket, urgent: t.urgent ? "no" : "yes" }} />}<RowButton action={setTicket} label={t.is_open ? "Close ticket" : "Open again"} values={{ ticket, open: t.is_open ? "no" : "yes" }} /></div></div>
      <section className="narrow"><Talk list={talk} team />{t.is_open && <Write action={answerTicket} id={t.id} name="ticket" label="Write a reply" />}</section></>;
  });
}
