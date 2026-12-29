import { ownerPage } from "../parts";
import { setContact, setMoneyRules, setNotice, setSwitch } from "../../actions";
import { Form, RowButton } from "../../forms";
import type { Contact } from "../../company/contact/page";
import { call } from "@/lib/orders";

type Settings = { commission: number; refund_limit: number; payout_days: number; orders_open: number; builders_open: number; notice: string };
export const metadata = { title: "Settings" };
export default () => ownerPage("settings", async () => {
  const [s, c] = await Promise.all([call<Settings>("read_settings"), call<Contact>("contact_details")]);
  const Switch = ({ k, title, on, yes, no, ask }: { k: string; title: string; on: boolean; yes: string; no: string; ask: string }) => <li><span><b>{title}</b><small>{on ? yes : no}</small></span><span className={on ? "ok" : "bad"}>{on ? "On" : "Off"}</span><RowButton action={setSwitch} label={on ? "Turn off" : "Turn on"} ask={on ? ask : undefined} values={{ key: k, on: on ? "no" : "yes" }} /></li>;
  return <><h1>Settings</h1><section><h2>Money rules</h2><Form action={setMoneyRules} button="Save money rules" className="short" ask="Save these money rules?">
      <label className="field"><span>Commission on sellers&apos; agents, in %</span><input name="commission" inputMode="numeric" maxLength={3} defaultValue={s.commission} required /><small>Counts for new orders only. Old orders keep their rate.</small></label>
      <label className="field"><span>Days before a seller is paid</span><input name="payout_days" inputMode="numeric" maxLength={3} defaultValue={s.payout_days} required /><small>Starts when the buyer has paid in full and accepted the work. Counts for new orders only.</small></label>
      <label className="field"><span>Largest refund an admin can decide, in rupees</span><input name="refund_limit" inputMode="numeric" maxLength={12} defaultValue={s.refund_limit} required /><small>Counts at once. Larger refunds come to you.</small></label></Form></section>
    <section><h2>Switches</h2><ul className="rows"><Switch k="orders_open" title="New orders" on={!!s.orders_open} yes="Buyers can order" no="Nobody can place a new order. Orders already placed go on" ask="Stop all new orders? Orders already placed go on." />
      <Switch k="builders_open" title="Agent seller applications" on={!!s.builders_open} yes="Anyone can apply to sell agents" no="No new applications. Current sellers go on as usual" ask="Stop new agent seller applications?" /></ul></section>
    <section><h2>Notice</h2><p className="sub">Shows at the top of every buyer and seller account. Leave it empty to show nothing.</p><Form action={setNotice} button="Save notice" className="short"><label className="field"><span>Text</span><textarea name="text" rows={2} maxLength={200} defaultValue={s.notice} /></label></Form></section>
    <section><h2>Contact details</h2><p className="sub">Everyone can see these on the Contact page and in Help. Leave a line empty to hide it.</p><Form action={setContact} button="Save contact details" className="short" keep><label className="field"><span>Email</span><input type="email" name="email" maxLength={254} defaultValue={c.email} /></label>
      <label className="field"><span>Phone</span><input name="phone" inputMode="tel" maxLength={25} defaultValue={c.phone} placeholder="+" /><small>With the country code, so people in every country can call.</small></label><label className="field"><span>Address</span><textarea name="address" rows={3} maxLength={300} defaultValue={c.address} /></label></Form></section></>;
});
