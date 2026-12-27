import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPlan, SYMBOLS, NOTIONAL_PER_LEG } from "./bot.mjs";

const COMMIT8 = "a1b2c3d4";

test("plan has exactly 12 orders", () => {
  assert.equal(buildPlan(COMMIT8).length, 12);
  assert.equal(SYMBOLS.length, 12);
});

test("every symbol is a NO leg", () => {
  for (const order of buildPlan(COMMIT8)) {
    assert.ok(order.symbol.includes("_NO."), order.symbol);
    assert.ok(order.symbol.endsWith(".POLYMARKET"), order.symbol);
  }
});

test("symbols are unique", () => {
  assert.equal(new Set(SYMBOLS).size, SYMBOLS.length);
});

test("total notional is 9600", () => {
  const total = buildPlan(COMMIT8).reduce((s, o) => s + Number(o.notional), 0);
  assert.equal(total, 9600);
  assert.equal(NOTIONAL_PER_LEG, "800.00");
});

test("all orders are prediction gtc buys", () => {
  for (const order of buildPlan(COMMIT8)) {
    assert.equal(order.asset_class, "prediction");
    assert.equal(order.time_in_force, "gtc");
    assert.equal(order.side, "buy");
    assert.equal(order.type, "market");
  }
});

test("tags follow mf1.<commit8>.<n> and are sequential", () => {
  const plan = buildPlan(COMMIT8);
  plan.forEach((order, i) => {
    assert.match(order.client_order_id, /^mf1\.[0-9a-f]{8}\.\d+$/);
    assert.equal(order.client_order_id, `mf1.${COMMIT8}.${i + 1}`);
  });
});

test("bad commit8 is rejected", () => {
  assert.throws(() => buildPlan("XYZ"));
  assert.throws(() => buildPlan(""));
  assert.throws(() => buildPlan(undefined));
});
