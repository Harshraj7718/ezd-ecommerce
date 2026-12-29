import "server-only";
import { isSeller } from "./menu";
import { call } from "./orders";

export type News = { unread: number; list: { id: number; body: string; href: string; ago: string; fresh: boolean }[] };
// How long ago reads the same in every country, so no time zone is needed.
function ago(at: string) {
  const min = Math.max(0, Math.floor((Date.now() - new Date(at).getTime()) / 60000)), say = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"} ago`;
  return min < 1 ? "Just now" : min < 60 ? say(min, "minute") : min < 1440 ? say(Math.floor(min / 60), "hour") : say(Math.floor(min / 1440), "day");
}
export async function myNews(): Promise<News> {
  const r = await call<{ unread: number; list: { id: number; body: string; href: string; at: string; fresh: boolean }[] }>("my_notifications", { p_seller: await isSeller() });
  return { unread: r.unread, list: r.list.map(({ at, ...n }) => ({ ...n, ago: ago(at) })) };
}
