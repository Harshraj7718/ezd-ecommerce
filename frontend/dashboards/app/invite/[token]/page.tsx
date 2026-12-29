import { acceptInvite, signOut, signUp } from "../../actions";
import { Form } from "../../forms";
import { Door, Password } from "../../parts";
import { access, backend } from "@/lib/server";
import { ROLE_NAMES, type Role } from "@/lib/hosts";

export const metadata = { title: "Your invite" };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, { data } = await (await backend()).rpc("read_invite", { p_token: token }), invite = data?.[0] as { email: string; role: Role } | undefined;
  if (!invite) return <Door title="This link does not work"><p className="sub">It may be used, cancelled or more than 24 hours old. Ask for a new invite.</p></Door>;
  const me = await access(), here = `/invite/${token}`, role = ROLE_NAMES[invite.role].toLowerCase();
  if (me) return <Door title={`Join as ${role}`}><p className="sub">You are signed in as {me.name}. This invite is for {invite.email}.</p><Form action={acceptInvite} button="Accept invite"><input type="hidden" name="token" value={token} /></Form><form action={signOut}><button className="btn wide">Use another account</button></form></Door>;
  return <Door title={`Join as ${role}`}><p className="sub">Open an account for {invite.email}. We will email you a link to confirm it.</p>
    <Form action={signUp} button="Open my account"><input type="hidden" name="next" value={here} /><input type="hidden" name="email" value={invite.email} /><label className="field"><span>Your name</span><input name="name" autoComplete="name" required maxLength={80} /></label><Password fresh /></Form>
    <p className="after">Already have an account? <a href={`/sign-in?next=${here}`}>Sign in</a></p></Door>;
}
