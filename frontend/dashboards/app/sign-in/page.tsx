import { redirect } from "next/navigation";
import { signIn } from "../actions";
import { Form } from "../forms";
import { Choice, Door, Email, Password, asBuilder } from "../parts";
import { access, currentTeam } from "@/lib/server";
import { ROLE_NAMES, TEAM, safePath } from "@/lib/hosts";

export const metadata = { title: "Sign in" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; why?: string; as?: string }> }) {
  const { next: asked, why, as } = await searchParams, team = await currentTeam(), builder = !team && asBuilder(as, asked), next = asked === "/builder" ? "" : safePath(asked), choice = !team && !next;
  if (await access()) redirect(next || "/");
  return <Door title={team ? `${ROLE_NAMES[TEAM[team]]} sign-in` : "Sign in"}>
    {why === "time" && <p className="sub" role="status">You were signed out after 30 minutes without use.</p>}
    {why === "out" && <p className="sub" role="status">You are signed out.</p>}
    {why === "saved" && <p className="good" role="status">Your new password is saved. Sign in with it.</p>}
    {why === "link" && <p className="wrong" role="alert">That link has expired or was already used. Sign in, or ask for a new one.</p>}
    {choice && <Choice page="/sign-in" builder={builder} />}
    <Form action={signIn} button="Sign in"><input type="hidden" name="next" value={next} /><input type="hidden" name="as" value={builder ? "builder" : "client"} /><Email /><Password /></Form>
    <p className="after"><a href="/forgot">Forgot your password?</a>{!team && <><br />New here? <a href={builder ? "/sign-up?as=builder" : next ? `/sign-up?next=${next}` : "/sign-up"}>Open an account</a></>}</p></Door>;
}
