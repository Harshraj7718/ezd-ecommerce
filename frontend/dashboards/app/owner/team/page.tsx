import { ownerPage } from "../parts";
import { cancelInvite, removeRole, resetCode, sendStrike, setTeamPassword, setPowers, signOutPerson, takeBackStrike } from "../../actions";
import { Form, InviteForm, LoginForm, NewPassword, Powers, RowButton } from "../../forms";
import { Pal } from "../../home";
import { when } from "../../parts";
import { strikes, type Strike } from "../../team/strikes";
import { call } from "@/lib/orders";
import { POWERS, ROLE_NAMES, type Power, type Role } from "@/lib/hosts";

type Member = { user_id: string; name: string; email: string; role: Role; has_code: boolean; is_me: boolean; powers: Power[]; last_in: string | null };
type Invite = { id: string; email: string; role: Role; expires_at: string; expired: boolean; powers: Power[] };
const work = (r: Role, p: Power[]) => r === "admin" ? `Admin for ${POWERS.filter(x => p.includes(x[0])).map(x => x[1].toLowerCase()).join(", ")}` : ROLE_NAMES[r];

const Line = ({ m, got = [], canStrike, canPassword }: { m: Member; got?: Strike[]; canStrike?: boolean; canPassword?: boolean }) => <li><span className="id">{m.role !== "builder" && <Pal id={m.user_id} />}<span><b>{m.name}{m.is_me && " (you)"}</b><small>{work(m.role, m.powers)}, {m.email}</small><small>{m.last_in ? `Last signed in ${when(m.last_in)}` : "Never signed in"}{m.role !== "builder" && !m.has_code && ". No phone code yet"}</small>{got.length > 0 && <small className="bad">{got.length === 1 ? "1 strike" : `${got.length} strikes`}</small>}</span></span>
  {!m.is_me && <div className="decide"><details><summary className="btn">Manage</summary>{m.role === "admin" && <Form action={setPowers} button="Save work"><input type="hidden" name="user" value={m.user_id} /><Powers on={m.powers} /></Form>}
    {canPassword && <Form action={setTeamPassword} button="Set new password" ask={`Set a new password for ${m.name}? The old one stops working and they are signed out.`} keep><input type="hidden" name="user" value={m.user_id} /><NewPassword /></Form>}
    <div className="acts"><RowButton action={signOutPerson} label="Sign out everywhere" ask={`Sign ${m.name} out on every device?`} values={{ user: m.user_id }} />
      {m.role !== "builder" && m.has_code && <RowButton action={resetCode} label="Reset phone code" ask={`Call ${m.name} first to make sure it is really them. After this, whoever knows the password can set up a new phone. Go on?`} values={{ user: m.user_id }} />}
      <RowButton action={removeRole} label="Remove role" ask={`Remove ${m.name} as ${ROLE_NAMES[m.role].toLowerCase()}? They are signed out at once.`} values={{ user: m.user_id, role: m.role }} /></div></details>
    {canStrike && <details><summary className="btn">Send a strike</summary><Form action={sendStrike} button="Send the strike" ask={`Send strike ${got.length + 1} to ${m.name}? They see it at once.`}><input type="hidden" name="user" value={m.user_id} /><label className="field"><span>What went wrong</span><textarea name="reason" rows={3} maxLength={500} required /></label></Form></details>}</div>}</li>;

export const metadata = { title: "Team" };
export default () => ownerPage("team", async () => {
  const [team, invites, given] = await Promise.all([call<Member[]>("list_team"), call<Invite[]>("list_invites"), strikes()]), staff = team.filter(m => m.role !== "builder"), builders = team.filter(m => m.role === "builder"), of = (id: string) => given.filter(s => s.user === id), owners = new Set(team.filter(m => m.role === "super_admin").map(m => m.user_id));
  return <><h1>Your team</h1><section><h2>Add an admin or a core developer</h2><p className="sub">Only a super admin can open these accounts. You choose the email address and the password.</p><LoginForm />
    <details className="by-link"><summary>Send an invite link instead</summary><p className="sub">For a super admin, an agent seller, or someone who already has an account. They keep their own password.</p><InviteForm /></details></section>
    {invites.length > 0 && <section><h2>Waiting to join</h2><ul className="rows">{invites.map(i => <li key={i.id}><span><b>{i.email}</b><small>{work(i.role, i.powers)}. {i.expired ? "Link expired, make a new one" : `Link works until ${when(i.expires_at)}`}</small></span><RowButton action={cancelInvite} label="Cancel invite" ask={`Cancel the invite for ${i.email}?`} values={{ id: i.id }} /></li>)}</ul></section>}
    <section><h2>People with access</h2><ul className="rows">{staff.map(m => <Line key={m.user_id + m.role} m={m} got={of(m.user_id)} canStrike={!owners.has(m.user_id)} canPassword={!owners.has(m.user_id) && !builders.some(b => b.user_id === m.user_id)} />)}</ul></section>
    <section><h2>Strikes</h2><p className="sub">A strike is a warning to an admin or a core developer. They see it on their dashboard and in their notifications. Nothing else happens by itself.</p>{given.length ? <ul className="rows">{given.map(s => <li key={s.id}><span><b>{team.find(m => m.user_id === s.user)?.name ?? "No longer on the team"}, strike {of(s.user).indexOf(s) + 1}</b><small>{s.reason}</small><small>{s.by ? `From ${s.by}, ` : ""}{when(s.at)}</small></span><RowButton action={takeBackStrike} label="Take it back" ask="Take this strike back? The person is told." values={{ strike: String(s.id) }} /></li>)}</ul> : <p className="empty">Nobody has a strike.</p>}</section>
    {builders.length > 0 && <section><h2>Agent sellers</h2><ul className="rows">{builders.map(m => <Line key={m.user_id} m={m} />)}</ul></section>}</>;
});
