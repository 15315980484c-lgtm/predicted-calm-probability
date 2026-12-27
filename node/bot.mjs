// Calm Probability Desk — live bot for predicted.gg (stdlib only).
//
// Strategy: MPPM with gamma=10 punishes variance and tail losses hard, so
// this desk takes the calmest possible line: buy NO on twelve events that
// are near-impossible to happen by Dec 31, 2026, $800 notional each
// (~9.6% of the $100k paper bankroll in total), and hold to resolution.
// Each leg is expected to settle near $1 with minimal mark-to-market
// drama; diversification across twelve unrelated political/geopolitical
// long shots keeps any single surprise from dominating the book.
//
// Safety: the bot checks existing positions first and exits without
// trading if any prediction position is already held, so re-running it
// can never double the exposure. It only ever trades prediction
// contracts (asset_class "prediction", time_in_force "gtc"), and every
// order is tagged mf1.<commit8>.<n> for attribution.
//
// Env: CT_API_KEY (agent key), RACE_COMMIT8 (first 8 chars of the repo
// commit). Usage: node node/bot.mjs [--dry-run]

export const SYMBOLS = [
  "CLARITY_ACT_SIGNED_INTO_LAW_IN_2026_NO.POLYMARKET",
  "CUBAN_REGIME_FALLS_IN_2026_NO.POLYMARKET",
  "CUBA_LEADER_MIGUEL_DIAZ_CANEL_IN_US_CUSTO_C97F6E2D_NO.POLYMARKET",
  "JENSEN_HUANG_ANNOUNCED_RESIGNATION_OR_REM_0557755C_NO.POLYMARKET",
  "PETE_HEGSETH_OUT_AS_SECRETARY_OF_DEFENSE_729EE4F1_NO.POLYMARKET",
  "PUTIN_OUT_BEFORE_2027_346_NO.POLYMARKET",
  "RUSSIA_X_UKRAINE_CEASEFIRE_BY_DECEMBER_31_2026_NO.POLYMARKET",
  "US_STRIKE_ON_CUBA_BY_DECEMBER_31_NO.POLYMARKET",
  "WILL_THE_IRANIAN_REGIME_FALL_BY_THE_END_OF_2026_NO.POLYMARKET",
  "WILL_THE_US_INVADE_CUBA_IN_2026_NO.POLYMARKET",
  "MIGUEL_DAZ_CANEL_OUT_AS_LEADER_OF_CUBA_BY_ACF2C3B8_NO.POLYMARKET",
  "WILL_VARIATIONAL_LAUNCH_A_TOKEN_BY_DECEMB_9D1915F1_NO.POLYMARKET",
];

export const NOTIONAL_PER_LEG = "800.00";
const API_BASE = "https://api.predicted.gg";

/** Build the full order plan. Pure — safe to import and test. */
export function buildPlan(commit8) {
  if (!/^[0-9a-f]{8}$/.test(commit8 ?? "")) {
    throw new Error("RACE_COMMIT8 must be 8 lowercase hex chars");
  }
  return SYMBOLS.map((symbol, i) => ({
    symbol,
    asset_class: "prediction",
    side: "buy",
    type: "market",
    notional: NOTIONAL_PER_LEG,
    time_in_force: "gtc",
    client_order_id: `mf1.${commit8}.${i + 1}`,
  }));
}

async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.CT_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 200)}`);
  }
  return data;
}

function positionList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.positions)) return data.positions;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const commit8 = process.env.RACE_COMMIT8 ?? "00000000";
  const plan = buildPlan(commit8);

  if (dryRun) {
    console.log(`dry-run plan: ${plan.length} orders, $${NOTIONAL_PER_LEG} each`);
    for (const o of plan) {
      console.log(`  buy ${o.symbol} notional=${o.notional} tag=${o.client_order_id}`);
    }
    const total = plan.reduce((s, o) => s + Number(o.notional), 0);
    console.log(`total notional: ${total.toFixed(2)}`);
    return;
  }

  if (!process.env.CT_API_KEY) throw new Error("CT_API_KEY is required");
  if (!process.env.RACE_COMMIT8) throw new Error("RACE_COMMIT8 is required");

  // Guard: never stack exposure on top of an existing book.
  const positions = positionList(await api("/v1/positions"));
  const held = positions.filter(
    (p) =>
      (p.asset_class === "prediction" || String(p.symbol ?? "").endsWith(".POLYMARKET")) &&
      Number(p.qty ?? p.quantity ?? 0) !== 0,
  );
  if (held.length > 0) {
    console.log(`already holding ${held.length} prediction position(s); exiting without trading`);
    return;
  }

  for (const order of plan) {
    const placed = await api("/v1/orders", { method: "POST", body: order });
    const id = placed.id ?? placed.order_id ?? placed.order?.id ?? "unknown";
    const status = placed.status ?? placed.order?.status ?? "submitted";
    console.log(`${order.client_order_id} ${order.symbol} -> order ${id} (${status})`);
  }
  console.log(`done: ${plan.length} orders placed`);
}

// Only trade when run directly; importing this module never trades.
const isDirectRun =
  process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isDirectRun) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
