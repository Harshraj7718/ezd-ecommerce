// The live build: one Vercel project with the shop and the dashboards together. The shop's files are copied next to the app, and SHOP tells the app to serve them.
import { cpSync } from "node:fs";
import { spawnSync } from "node:child_process";
cpSync(new URL("../website", import.meta.url), new URL("./public", import.meta.url), { recursive: true, filter: f => !f.endsWith(".md") });
process.exit(spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", cwd: import.meta.dirname, env: { ...process.env, SHOP: "1" } }).status ?? 1);
