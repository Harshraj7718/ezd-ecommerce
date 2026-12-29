// The addresses of the live site, where each team address has its own name and the website passes account pages on.
import { test } from "node:test";
import assert from "node:assert/strict";
Object.assign(process.env, { VERCEL_ENV: "production", SITE_HOST: "shop.example", ADMIN_HOST: "shop-admin.example", OWNER_HOST: "shop-owner.example", DEV_HOST: "shop-dev.example" });
const { hostOf, roleHost, teamHost } = await import("../lib/hosts.ts"), h = (host, fwd = host) => new Headers({ host, "x-forwarded-host": fwd });
test("live team addresses open their own dashboard, and nothing else does", () => {
  assert.deepEqual(["shop-admin.example", "shop-owner.example", "shop-dev.example", "app.example", "shop.example", "shop-owner.example.evil.test"].map(x => teamHost(h(x))), ["admin", "owner", "dev", null, null, null]);
});
test("links use the website's address, not the address of the app behind it", () => {
  assert.equal(hostOf(h("app.example")), "shop.example"); assert.equal(hostOf(h("shop-owner.example")), "shop-owner.example");
  assert.deepEqual(["admin", "super_admin", "developer", "builder"].map(r => roleHost(r, "shop-owner.example")), ["shop-admin.example", "shop-owner.example", "shop-dev.example", "shop.example"]);
});
