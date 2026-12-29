import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { backend } from "@/lib/server";
import { safePath } from "@/lib/hosts";

// The link in our emails lands here.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams, token_hash = q.get("token_hash"), type = q.get("type");
  if (token_hash && (type === "email" || type === "recovery")) {
    const { error } = await (await backend()).auth.verifyOtp({ type, token_hash });
    // Someone who opened a builder account comes back here to finish it, maybe in another browser.
    if (!error && q.get("next") === "/builder") (await cookies()).set("side", "builder", { path: "/", httpOnly: true, sameSite: "lax", maxAge: 31536000 });
    if (!error) redirect(type === "recovery" ? "/new-password" : safePath(q.get("next"), "/"));
  }
  redirect("/sign-in?why=link");
}
