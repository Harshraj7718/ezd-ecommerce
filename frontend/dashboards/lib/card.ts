import "server-only";
import { cache } from "react";
import { call } from "./orders";
import { isSeller } from "./menu";
import { backend, currentTeam } from "./server";
import { ROLE_NAMES, TEAM } from "./hosts";

export type Card = { name: string; email: string; company_id: string | null; joined: string; avatar: number; job: string };
// The company card of the person who is signed in. The designation is the job of the address they are on.
export const myCard = cache(async (): Promise<Card> => {
  const [card, team] = await Promise.all([call<Omit<Card, "job">>("my_card"), currentTeam()]);
  return { ...card, job: team ? ROLE_NAMES[TEAM[team]] : await isSeller() ? "Agent seller" : "Agent buyer" };
});
// The chosen pictures of the team. Someone without team access simply gets none.
export const teamFaces = cache(async (): Promise<Record<string, number>> => (await (await backend()).rpc("team_avatars")).data ?? {});
