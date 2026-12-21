// Copy the single-file build and its data to the site folder /ai_supply_chain/.
import { mkdirSync, copyFileSync } from "node:fs";
const out = new URL("../../ai_supply_chain/", import.meta.url);
mkdirSync(out, { recursive: true });
copyFileSync(new URL("dist/index.html", import.meta.url), new URL("index.html", out));
copyFileSync(new URL("data/chain.json", import.meta.url), new URL("chain.json", out));
console.log("published to", out.pathname);
