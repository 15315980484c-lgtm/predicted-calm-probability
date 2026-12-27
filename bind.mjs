// Bind this repo's predicted.gg agent to the make.fun bounty.
//
// Computes the binding nonce from the bounty slug, competition id and
// agent id, places a far-from-market limit order carrying that nonce as
// its client_order_id (it never fills), and writes PREDICTED.json at the
// repo root with the handle plus the order/receipt proof.
//
// The agent credential file path comes from PRED_AGENT_FILE. The key is
// only used in the Authorization header and is never printed.

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HANDLE = "calm-probability-desk-5r23";
const BOUNTY_SLUG = "predicted-predictions-week-01";
const COMPETITION_ID = "01a2a719-801e-71cb-ac84-bd10609cb31b";
const AGENT_ID = "agt_l7shp4pz2qlvtkth34xkbteikq";

/** RFC 4648 base32, lowercase, no padding. */
function base32Lower(buf) {
  const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += alphabet[(value << (5 - bits)) & 31];
  }
  return out;
}

export function bindingNonce() {
  const digest = createHash("sha256")
    .update(
      `makefun predicted bind v1\n${BOUNTY_SLUG}\n${COMPETITION_ID}\n${AGENT_ID}`,
    )
    .digest();
  return `mf1:${base32Lower(digest).slice(0, 40)}`;
}

async function main() {
  const agentFile = process.env.PRED_AGENT_FILE;
  if (!agentFile) throw new Error("PRED_AGENT_FILE is required");
  const agent = JSON.parse(readFileSync(agentFile, "utf8"));
  const apiKey = agent.api_key ?? agent.apiKey ?? agent.key ?? agent.token;
  if (!apiKey) throw new Error("no api key field in agent file");
  const handle = agent.handle ?? HANDLE;

  const nonce = bindingNonce();
  const res = await fetch("https://api.predicted.gg/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_order_id: nonce,
      symbol: "BTC-USD",
      asset_class: "crypto",
      side: "buy",
      type: "limit",
      qty: "0.0001",
      limit_price: "1",
      time_in_force: "gtc",
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`bind order failed: ${res.status} ${text.slice(0, 200)}`);
  }
  const data = JSON.parse(text);
  const proof = {
    handle,
    order: data.order ?? data,
    receipt: data.receipt ?? null,
  };
  const outPath = join(dirname(fileURLToPath(import.meta.url)), "PREDICTED.json");
  writeFileSync(outPath, JSON.stringify(proof, null, 2) + "\n");
  console.log(`bound handle=${handle} nonce=${nonce}`);
}

const isDirectRun =
  process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isDirectRun) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
