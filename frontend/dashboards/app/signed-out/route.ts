import { redirect } from "next/navigation";
import { backend } from "@/lib/server";

// Clears the cookie of a session that the database has already closed.
export async function GET() {
  await (await backend()).auth.signOut({ scope: "local" });
  redirect("/sign-in?why=time");
}
