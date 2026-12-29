import { apply, sendApplication } from "./actions";
import { hereCountry, myDetails } from "@/lib/details";
import { COUNTRIES } from "@/lib/identity";
import { AddAgents, PaperButton, WhoFields, WorkFields } from "./client";
import { Overview } from "./overview";
import { AppealBox, myAgents, myBuilder } from "./parts";
import { Form, RowButton } from "../forms";
import { Home, MyCard, ShopSide } from "../home";
import { Hero } from "../parts";
import { needSeller } from "@/lib/menu";
import { agentStatus, type MyBuilder, type Sale } from "@/lib/builder";
import { paperName } from "@/lib/identity";
import { call, day } from "@/lib/orders";

async function Application({ b, name }: { b: MyBuilder; name: string }) {
  if (b.status === "sent") return <Hero name={name} title="We are checking your application" text={`You sent it on ${day(b.sent_at!)}. We answer in up to 3 working days, and the answer shows up here.`} />;
  if (b.status === "rejected") return <><Hero name={name} title="We could not accept your application" text={b.answer} /><AppealBox a={b.appeal} /></>;
  if (b.status === "approved") return <Hero name={name} title="Your agent seller account is closed" text={<>Your agents are not on sale. <a href="/account/help">Write to us</a> if you think this is a mistake.</>} />;
  if (!b.applications_open && b.status !== "changes") return <Hero name={name} title="We are not taking new sellers right now" text={`Please come back later.${b.status === "draft" ? " Your saved details stay here." : ""}`} />;
  const saved = b.status !== "new", [d, here] = await Promise.all([myDetails(), hereCountry()]);
  return <><Hero name={name} title={saved ? "Finish your agent seller profile" : "Create your agent seller profile"} text="Sell your agents on EzyDhandha. Save your profile, add your identity paper and send it. An admin checks it before you can sell." /><p className="sub">We keep {b.commission}% of each sale. You get the rest {b.payout_days} days after the buyer has paid and accepted the work.</p>
    {b.status === "changes" && <div className="note" role="status"><b>Please fix this and send it again</b><br />{b.answer}</div>}
    <Form action={apply} button="Save profile" className="form" keep><fieldset><legend>What buyers see</legend><label className="field"><span>Your name or studio name</span><input name="name" defaultValue={b.name} maxLength={60} required /></label></fieldset>
      <fieldset><legend>Your work</legend><label className="field"><span>What do you build?</span><textarea name="about" rows={3} defaultValue={b.about} maxLength={600} required /></label></fieldset>
      <fieldset><legend>Portfolio</legend><WorkFields b={b} /><label className="field"><span>Other past work (optional)</span><textarea name="past_work" rows={3} defaultValue={b.past_work} maxLength={600} /></label></fieldset>
      <WhoFields b={b} countries={COUNTRIES} d={d} here={here} /></Form>
    {saved && <section className="form"><h2>{paperName(b.country!, b.id_kind!)}</h2><p className="sub">{b.has_paper ? "We have your file. Replace it if you chose a different paper." : "Add a photo or PDF of it, under 5 MB. The name and number must be easy to read. Only our admins can open it."}</p><div className="acts"><PaperButton has={b.has_paper} /></div></section>}
    {saved && b.has_paper && <section className="form"><h2>Ready?</h2><p className="sub">You cannot change your details while we check them. Save them first if you changed anything.</p><div className="acts"><RowButton action={sendApplication} label="Send application" main values={{}} /></div></section>}</>;
}

export const metadata = { title: "Selling" };
export default async function Page() {
  const { me } = await needSeller(), b = await myBuilder();
  if (!b.open) return <Home side={<MyCard />}><Application b={b} name={me.name} /></Home>;
  const side = <ShopSide links={[["Add agents", "One or several at once", "#add", "M12 5v14M5 12h14"], ["Earnings", "Sales, share and payouts", "/builder/earnings", "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"], ["Your profile", "Bank account and portfolio", "/builder/profile", "M12 12a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM3.500 21c1-4.500 4.500-6 8.500-6s7.500 1.500 8.500 6"], ["Ask for help", "Our team answers here", "/account/help", "M4 4h16v12H9l-5 4zM8 8h8M8 12h5"]]} />;
  const [agents, { sales }] = await Promise.all([myAgents(), call<{ sales: Sale[] }>("my_earnings")]), fix = agents.filter(a => a.status === "changes"), live = agents.filter(a => agentStatus(a).on === "Live").length, sold = agents.reduce((n, a) => n + a.orders, 0);
  const left = 10 - agents.filter(a => !a.is_live && a.status !== "rejected").length;
  const add = <section id="add"><h2>Add agents</h2><p className="sub">Add one or several at once. Give each a name now and fill in the rest later.</p><AddAgents left={left} /></section>;
  return <><Hero name={me.name} pic="social-media" title={fix.length ? `${fix[0].draft.name || "An agent"} needs changes` : agents.length ? `${live} ${live === 1 ? "agent" : "agents"} on sale` : "Add your first agent"}
      text={fix.length ? "Read our comments, fix them and send it again." : agents.length ? `${sold} ${sold === 1 ? "order" : "orders"} so far. You keep ${100 - b.commission}% of each sale.` : "Fill in what it does, add a demo link and send it to us. It goes on sale once an admin has tried it."}>
      {fix.length > 0 && <a className="btn main" href={`/builder/agents/${fix[0].id}`}>Read the comments</a>}<a className={fix.length ? "btn" : "btn main"} href="#add">Add agents</a>{agents.length > 0 && <a className="btn" href="/builder/earnings">See earnings</a>}</Hero>
    {agents.length > 0 && <Overview agents={agents} sales={sales} side={side}>{add}</Overview>}
    {agents.length === 0 && <Home side={side}>{add}</Home>}</>;
}
