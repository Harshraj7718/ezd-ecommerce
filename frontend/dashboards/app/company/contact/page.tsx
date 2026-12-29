import { PAGES } from "../text";
import { call } from "@/lib/orders";

export type Contact = { email: string; phone: string; address: string };
export const metadata = { title: "Contact details" };
export default async function Page() {
  const c = await call<Contact>("contact_details");
  return <article className="legal"><h1>Contact details</h1><p className="sub">For an order, the fastest way is a message on the order page. For anything else, use one of these.</p>
    <dl className="left contact">{c.email && <><dt>Email</dt><dd><a href={`mailto:${c.email}`}>{c.email}</a></dd></>}{c.phone && <><dt>Phone</dt><dd><a href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>{c.phone}</a></dd></>}{c.address && <><dt>Address</dt><dd>{c.address}</dd></>}<dt>With an account</dt><dd><a href="/account/help">Ask our team on the Help page</a></dd></dl>
    <nav className="acts" aria-label="More about EzyDhandha">{PAGES.filter(p => p[1] !== "/company/contact").map(([name, href]) => <a className="btn" key={href} href={href}>{name}</a>)}</nav></article>;
}
