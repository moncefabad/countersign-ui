// npm run tokens: Figma snapshot -> tokens/countersign.tokens.json -> registry/countersign/styles/countersign.css
import { writeFileSync } from "node:fs";
import { SNAPSHOT, TOKENS, CSS, readJSON, snapshotToTokens, tokensToCss } from "./lib.mjs";

const tokens = snapshotToTokens(readJSON(SNAPSHOT));
writeFileSync(TOKENS, JSON.stringify(tokens, null, 2) + "\n");
writeFileSync(CSS, tokensToCss(tokens));
console.log("tokens: wrote tokens/countersign.tokens.json and registry/countersign/styles/countersign.css");
