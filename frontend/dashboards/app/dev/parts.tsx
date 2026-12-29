import type { ReactNode } from "react";
import { NoAccess, Shell } from "../parts";
import { badges, workLinks } from "../team/links";
import { redirect } from "next/navigation";
import { call } from "@/lib/orders";
import { needTeam } from "@/lib/server";
import type { Staff } from "@/lib/workspace";

// Every core developer page goes through here. Nothing is loaded before the access check has passed.
export async function devPage(on: string, body: (staff: Staff) => ReactNode | Promise<ReactNode>) {
  const { me, allowed } = await needTeam("dev");
  if (!allowed) return <NoAccess me={me} label="Core developer" />;
  // A new core developer completes the profile before anything else opens. The database refuses the rest until then.
  const staff = await call<Staff>("my_staff");
  if (!staff.ready && on !== "profile") redirect("/profile");
  // The page first, then the numbers: opening a chat clears its number.
  const page = await body(staff), count = staff.ready ? await badges() : null;
  const all = count ? workLinks(count, {}, false) : [], bell = all.filter(l => l.key === "notifications");
  return <Shell me={me} label="Core developer" on={on} main={[...(count ? [{ key: "overview", name: "Overview", href: "/", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" }] : []), ...all.filter(l => l.key !== "notifications"), { key: "profile", name: "My profile", href: "/profile", icon: "M12 12a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM3.500 21c1-4.500 4.500-6 8.500-6s7.500 1.500 8.500 6" }]} work={bell}>{page}</Shell>;
}
