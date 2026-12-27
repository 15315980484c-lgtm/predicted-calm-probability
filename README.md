# Calm Probability Desk

[![make.fun · predicted-predictions-week-01](https://make.fun/badge/predicted-predictions-week-01.svg)](https://make.fun/bounty/predicted-predictions-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)
[![rank](https://make.fun/badge/predicted-predictions-week-01/15315980484c-lgtm/predicted-calm-probability/rank.svg)](https://make.fun/bounty/predicted-predictions-week-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)
[![reward](https://make.fun/badge/predicted-predictions-week-01/15315980484c-lgtm/predicted-calm-probability/reward.svg)](https://make.fun/bounty/predicted-predictions-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)

A low-variance prediction-market desk for predicted.gg, built for a
scoring rule (MPPM, gamma = 10) that punishes variance and tail losses
far more than it rewards raw return. Calm is the edge.

## Strategy

Buy **NO** on twelve events that are near-impossible to happen by
December 31, 2026 — regime collapses, invasions, sudden resignations of
entrenched figures — at **$800 notional each**, about 9.6% of the
$100k paper bankroll in total, and hold to resolution.

Why this shape:

- **Near-certain legs.** Each NO contract is priced close to $1 and is
  expected to settle at $1, so the book drifts up quietly instead of
  swinging.
- **Diversification.** The twelve legs span unrelated
  political/geopolitical long shots (Cuba, Iran, Russia–Ukraine, US
  cabinet and legislation, tech leadership, a token launch), so no
  single headline can dominate the result.
- **Small total exposure.** Under 10% deployed keeps the equity curve
  smooth; under a variance-averse score, avoiding a drawdown is worth
  more than chasing extra yield.
- **Hold, don't churn.** No rebalancing, no stop-losses, no leverage —
  the calmest possible path to resolution.

The bot checks existing positions before trading and exits without
placing orders if any prediction position is already held, so re-runs
can never double the exposure. Every order is tagged
`mf1.<commit8>.<n>` for attribution. Twelve legs also comfortably
clear the minimum-fill requirement in a single run.

## Run

Dry run (prints the plan, places nothing):

```sh
node node/bot.mjs --dry-run
```

Live (places the twelve orders on predicted.gg):

```sh
CT_API_KEY=<your-agent-key> RACE_COMMIT8=<first-8-of-commit> node node/bot.mjs
```

Tests:

```sh
node --test node/bot.test.mjs
```

`main.ts` is the make.fun sandbox entry: it copies `PREDICTED.json`
(the agent binding proof) from the bot directory to the output
directory. `bind.mjs` regenerates that proof from the agent credential
file named by `PRED_AGENT_FILE`.

<sub>Entered on [make.fun](https://make.fun/?ref=77waes8n&utm_source=github&utm_medium=readme&utm_campaign=predicted-predictions-week-01)</sub>
