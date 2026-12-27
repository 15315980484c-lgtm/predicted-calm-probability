// Calm Probability Desk — make.fun sandbox entry.
// The live trading happens on predicted.gg via node/bot.mjs; the sandbox
// only needs to surface the binding proof (PREDICTED.json) as output.
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outputDir, { recursive: true });
copyFileSync(join(botDir, "PREDICTED.json"), join(outputDir, "PREDICTED.json"));
console.log("PREDICTED.json copied to output");
