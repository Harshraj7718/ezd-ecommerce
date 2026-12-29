import { redirect } from "next/navigation";
import { signOut } from "../actions";
import { EnterCode, SetUpCode } from "../forms";
import { Door } from "../parts";
import { backend, needPerson } from "@/lib/server";
import { safePath } from "@/lib/hosts";

export const metadata = { title: "Phone code" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { me } = await needPerson(), next = safePath((await searchParams).next);
  if (me.code_passed) redirect(next || "/");
  const { data } = await (await backend()).auth.mfa.listFactors(), factor = data?.totp[0];
  return <Door title={factor ? "Enter your phone code" : "Set up your phone code"}>
    <p className="sub">{factor ? "Open your authenticator app and type the 6 numbers for EzyDhandha." : "Team accounts need a second check. Install an app such as Google Authenticator, then scan the code we show you."}</p>
    {factor ? <EnterCode factor={factor.id} next={next} /> : <SetUpCode />}
    <form action={signOut} className="after"><button className="btn wide">Sign out</button></form></Door>;
}
