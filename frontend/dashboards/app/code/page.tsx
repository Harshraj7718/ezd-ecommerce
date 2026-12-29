import { redirect } from "next/navigation";
import { signOut } from "../actions";
import { EmailCode } from "../forms";
import { Door } from "../parts";
import { needPerson } from "@/lib/server";
import { safePath } from "@/lib/hosts";

export const metadata = { title: "Email code" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { me } = await needPerson(), next = safePath((await searchParams).next);
  if (me.code_passed) redirect(next || "/");
  return <Door title="Check your email">
    <p className="sub">Team accounts need a second check. We email you a code, and you type it here.</p>
    <EmailCode next={next} />
    <form action={signOut} className="after"><button className="btn wide">Sign out</button></form></Door>;
}
