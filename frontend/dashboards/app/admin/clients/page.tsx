import { adminPage } from "../parts";
import { call, day, rs } from "@/lib/orders";
import type { Client } from "@/lib/admin";

export const metadata = { title: "Agent buyers" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = String((await searchParams).q ?? "").trim();
  return adminPage("clients", async () => {
    const all = await call<Client[]>("team_clients"), list = all.filter(c => [c.name, c.social, c.website, ...c.people.flatMap(p => [p.name, p.email])].join(" ").toLowerCase().includes(q.toLowerCase()));
    return <><h1>Agent buyers</h1><form className="find" role="search"><input type="search" name="q" defaultValue={q} aria-label="Search buyers" placeholder="Business, person or email" /><button className="btn">Search</button></form>
      {list.length ? <ul className="rows">{list.map(c => <li key={c.id}><a className="order" href={`/clients/${c.id}`}><span><b>{c.name}</b><small>{c.people[0]?.email ?? "No one can sign in"}, since {day(c.since)}</small></span><span>{c.orders} {c.orders === 1 ? "order" : "orders"}</span><span>{rs(c.paid)} paid</span></a></li>)}</ul> : <p className="empty">{q ? `Nothing found for "${q}".` : "No buyers yet."}</p>}</>;
  });
}
