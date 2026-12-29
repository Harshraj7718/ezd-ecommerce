"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { backend } from "@/lib/server";
import { safeError } from "@/lib/report";
import { putDetails } from "../actions";
import type { State } from "../actions";

export async function saveProfile(_: State, f: FormData): Promise<State> {
  const read = (k: string) => String(f.get(k) ?? "").trim(), first = read("first") === "1", wrong = await putDetails(f, false);
  if (wrong) return { error: wrong };
  const { error } = await (await backend()).rpc("save_staff", { p_name: read("name"), p_email: read("email"), p_country: read("country"), p_bank_name: read("bank_name"), p_account: read("account"), p_bank_code: read("bank_code") });
  if (error) return { error: safeError("save_staff", error, "Your profile could not be saved. Check what you typed and try again.") };
  revalidatePath("/dev", "layout");
  return first ? redirect("/profile?new=1") : { done: "Saved." };
}
