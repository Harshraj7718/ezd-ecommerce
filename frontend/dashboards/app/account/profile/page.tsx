import { cancelMemberInvite, inviteMember, removeMember, saveBusiness, saveMyName } from "../actions";
import { LinkForm } from "../client";
import { AboutYou, MyCard, MyDetails } from "../../home";
import { Form, RowButton } from "../../forms";
import { Activity, when } from "../../parts";
import { needBuyer } from "@/lib/menu";
import { call } from "@/lib/orders";

type Business = { name: string; social: string; website: string; is_owner: boolean; people: { id: string; name: string; email: string; is_owner: boolean; is_me: boolean }[]; invites: { id: string; email: string; expires_at: string; expired: boolean }[] };
export const metadata = { title: "Business profile" };
export default async function Page() {
  const { me } = await needBuyer(), b = await call<Business>("my_business");
  return <><h1>Business profile</h1><div className="split"><div>
    {b.is_owner ? <Form action={saveBusiness} button="Save business" className="short"><label className="field"><span>Business name</span><input name="name" defaultValue={b.name} maxLength={80} autoComplete="organization" required /></label>
      <label className="field"><span>Social media account (optional)</span><input name="social" inputMode="url" defaultValue={b.social} maxLength={300} placeholder="https://instagram.com/yourshop" autoComplete="off" /><small>The link to your Instagram, Facebook or other page.</small></label>
      <label className="field"><span>Website link (optional)</span><input name="website" inputMode="url" defaultValue={b.website} maxLength={300} placeholder="https://yourshop.com" autoComplete="url" /></label></Form>
      : <dl className="left"><dt>Business</dt><dd>{b.name || "No name yet"}</dd>{b.social && <><dt>Social media</dt><dd>{b.social}</dd></>}{b.website && <><dt>Website</dt><dd>{b.website}</dd></>}</dl>}
    <section><h2>Your name</h2><Form action={saveMyName} button="Save name" className="short"><label className="field"><span>Name shown in messages</span><input name="name" defaultValue={me.name} maxLength={80} autoComplete="name" required /></label></Form><p className="sub"><a href="/forgot">Change your password</a></p></section><AboutYou /></div>
    <aside><MyCard ask={false} /><MyDetails /><div className="box"><h2>People who can sign in</h2><p className="sub">Each person has their own password. They see all orders of this business.</p><ul className="mini">{b.people.map(p => <li key={p.id}><b>{p.name}{p.is_me && " (you)"}</b><small>Agent buyer, {p.is_owner ? "owner" : "staff"}. {p.email}</small>
      {b.is_owner && !p.is_me && <RowButton action={removeMember} label="Remove" ask={`Remove ${p.name}? They can no longer see your orders.`} values={{ user: p.id }} />}</li>)}
      {b.invites.map(i => <li key={i.id}><b>{i.email}</b><small>{i.expired ? "Link expired, make a new one" : `Invited, link works until ${when(i.expires_at)}`}</small>{b.is_owner && <RowButton action={cancelMemberInvite} label="Cancel invite" ask={`Cancel the invite for ${i.email}?`} values={{ id: i.id }} />}</li>)}</ul></div>
      {b.is_owner && <div className="box"><h2>Add a person</h2><LinkForm action={inviteMember} button="Make invite link" /></div>}</aside></div><Activity title="Your account activity" /></>;
}
