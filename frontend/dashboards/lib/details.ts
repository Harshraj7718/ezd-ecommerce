import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { call } from "./orders";

export type Details = { country: string | null; gender: string | null; age: number | null; fixed: boolean };
export const NONE: Details = { country: null, gender: null, age: null, fixed: false };
export const myDetails = cache(() => call<Details>("my_details"));

// The country this visit comes from. The company that hosts the website works it out and adds it to every request.
// On your own computer nobody adds it, so the form uses the time zone instead. We only fill in the form with it and keep nothing.
export async function hereCountry() {
  const h = await headers(), c = (h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? "").toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : "";
}
