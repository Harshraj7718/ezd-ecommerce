import { call } from "@/lib/orders";
import type { Content } from "@/lib/builder";

// listing is there only for agents our own team added in the shop
export type Bot = { id: string; name: string; hidden: boolean; orders: number; seller: string | null; listing: Content | null };
export const shopBots = () => call<Bot[]>("team_bots");
