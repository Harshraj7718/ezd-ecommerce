import { access } from "@/lib/server";
import { accountMenu, isSeller } from "@/lib/menu";
import { myNews } from "@/lib/news";

// The website asks this to show the person's name and account menu and notifications in place of the sign-in button, and to take the cart away for a builder.
export async function GET() {
  const me = await access();
  return Response.json(me ? { name: me.name, seller: await isSeller(), menu: await accountMenu(), news: await myNews() } : { name: null }, { headers: { "Cache-Control": "private, no-store" } });
}
