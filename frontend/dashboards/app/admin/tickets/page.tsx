import { TicketLine, adminPage } from "../parts";

export const metadata = { title: "Tickets" };
export default () => adminPage("tickets", ({ tickets }) => {
  const open = tickets.filter(t => t.is_open), closed = tickets.filter(t => !t.is_open).sort((a, b) => b.id - a.id);
  return <><h1>Tickets</h1><section><h2>Open</h2>{open.length ? <ul className="rows">{open.map(t => <TicketLine key={t.id} t={t} />)}</ul> : <p className="empty">No open tickets.</p>}</section>
    {closed.length > 0 && <section><h2>Closed</h2><ul className="rows">{closed.map(t => <TicketLine key={t.id} t={t} />)}</ul></section>}</>;
});
