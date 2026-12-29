import { notFound } from "next/navigation";
import { PrintButton } from "../../client";
import { needBuyer } from "@/lib/menu";
import { call, code, myOrders, names, rs } from "@/lib/orders";

export const metadata = { title: "Receipt" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { me } = await needBuyer(), { id } = await params, [orders, b] = await Promise.all([myOrders(), call<{ name: string }>("my_business")]);
  const o = orders.find(x => x.payments.some(p => String(p.id) === id)), p = o?.payments.find(x => String(x.id) === id); if (!o || !p) notFound();
  return <><a className="back" href="/account/payments">Back to payments</a><div className="box receipt"><img src="/assets/logo-full-black.svg" alt="EzyDhandha" width={174} height={31} /><h1>Payment receipt</h1>
    <dl><dt>Receipt number</dt><dd>R-{p.id}</dd><dt>Paid on</dt><dd>{new Date(p.paid_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</dd><dt>Received from</dt><dd>{b.name || me.name}</dd>
      <dt>For</dt><dd>{names(o)}, {code(o)}, {p.half === 1 ? "first" : "second"} half</dd>{p.method && <><dt>Paid by</dt><dd>{p.method}</dd></>}<dt className="sum">Amount</dt><dd className="sum">{rs(p.amount)}</dd></dl><p className="sub">This is a receipt, not a GST tax invoice.</p></div><div className="acts"><PrintButton /></div></>;
}
