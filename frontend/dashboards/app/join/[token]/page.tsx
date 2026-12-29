import { signOut, signUp } from "../../actions";
import { joinBusiness } from "../../account/actions";
import { Form } from "../../forms";
import { Door, Password } from "../../parts";
import { access, backend } from "@/lib/server";

export const metadata = { title: "Join a business" };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, { data } = await (await backend()).rpc("read_member_invite", { p_token: token }), invite = data?.[0] as { email: string; business: string } | undefined;
  if (!invite) return <Door title="This link does not work"><p className="sub">It may be used, cancelled or more than 24 hours old. Ask for a new invite.</p></Door>;
  const me = await access(), here = `/join/${token}`, title = `Join ${invite.business}`;
  if (me) return <Door title={title}><p className="sub">You are signed in as {me.name}. This invite is for {invite.email}.</p><Form action={joinBusiness} button="Join"><input type="hidden" name="token" value={token} /></Form><form action={signOut}><button className="btn wide">Use another account</button></form></Door>;
  return <Door title={title}><p className="sub">Open an account for {invite.email}. We will email you a link to confirm it.</p>
    <Form action={signUp} button="Open my account"><input type="hidden" name="next" value={here} /><input type="hidden" name="email" value={invite.email} /><label className="field"><span>Your name</span><input name="name" autoComplete="name" required maxLength={80} /></label><Password fresh /></Form>
    <p className="after">Already have an account? <a href={`/sign-in?next=${here}`}>Sign in</a></p></Door>;
}
