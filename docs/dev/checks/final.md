# Final check: Asset market

The whole game, once its last phase is built. The checks below ran on 2026-12-11. Flagged checks do not stop anything: fix them, or write next to them why they are accepted, before you sign off.

|  |  |
|---|---|
| Game | local.asset_market |
| Recorded test game | `automata` (6 round(s)) |
| Players | P1 trader_fundamental, P2 trader_momentum, P3 trader_noise, P4 trader_speculator |
| ibex | 0.16.0 |
| Plan | [plan.md](../plan.md) |
| Contracts | [phases.md](../phases.md) |


### Configuration the game read

| Value | Setting |
|---|---|
| initialCash | 600 |
| initialShares | 3 |
| dividends | 0, 8, 28, 60 |
| maxPrice | 1000 |
| dividendDraws | 60, 8, 28, 8, 8, 0 |
| seed | 20 |


---

## Checks: 3 flagged

| Group | Check | Result | Detail |
|---|---|---|---|
| 1 Paperwork | Plan approved | pass | by Makig on 2026-12-10 |
| 1 Paperwork | Sign-off: introduction | **FLAGGED** | docs/dev/checks/introduction.md is not signed off |
| 1 Paperwork | Sign-off: trading | **FLAGGED** | docs/dev/checks/trading.md is not signed off |
| 1 Paperwork | Sign-off: results | **FLAGGED** | docs/dev/checks/results.md is not signed off |
| 2 Schemas | ibex validate (structure, references) | pass |  |
| 2 Schemas | Manifest and examples agree | pass | 3 phases, 2 examples |
| 3 Build | npm run build (types, screens) | pass | 9.1 s |
| 4 Determinism | No chance, clock or kept state in the mechanics | pass | backend/src scanned |
| 4 Determinism | Replays twice the same | pass | ibex replay played the record twice with one outcome |
| 7 Who sees what | Hidden values stay hidden: introduction | pass | checked by draws.test.ts |
| 7 Who sees what | Hidden values stay hidden: trading | pass | checked by noninterference.test.ts |
| 7 Who sees what | Hidden values stay hidden: results | pass | the contract hides nothing in this phase |
| 8 Regression | Replay matches the committed outcome | pass |  |
| 8 Regression | npm test (every test) | pass | 107 tests in 9 files pass |
| 9 Payoffs | Rule oracle | pass | 6 round(s) follow the rule |
| 10 Examples | A Run example (automata only) | pass | automata |
| 10 Examples | A Play example (one human seat) | pass | play |
| 11 Live | npm run test:e2e (live game, timers) | pass | 2 test(s) pass, 4.7 s |
| 12 Robustness | checkSaves | pass | a saved and restored game ends the same (saves.test.ts) |
| 12 Robustness | checkIsolation | pass | games running together do not reach each other (isolation.test.ts) |
| 13 Data | Exporter registered | pass | compare its columns with the plan's "Data to export" by hand |


---

## Phase sign-offs

| Phase | Sign-off | By |
|---|---|---|
| introduction | not signed |  |
| trading | not signed |  |
| results | not signed |  |


---

## Payoffs recomputed from the plan's rule

The rule is written out again in `checks/oracle.mjs`, apart from the game's code: the inputs, then the rule's values next to the game's. All 6 rounds follow the rule; round 2 is shown.

### Round 2: Do cash and shares follow the call market and the dividend, and is the payment the cash after the last period? **Pass.**

**Inputs:**

| Input | All players |
|---|---|
| price | 108 |
| volume | 1 |
| dividend | 8 |


**Expected by the rule, and what the game settled:**

| Value | Rule | Game |  |
|---|---|---|---|
| 1.payoff | 0 | 0 | same |
| 1.balance | 0 | 0 | same |
| 2.payoff | 0 | 0 | same |
| 2.balance | 0 | 0 | same |
| 3.payoff | 0 | 0 | same |
| 3.balance | 0 | 0 | same |
| 4.payoff | 0 | 0 | same |
| 4.balance | 0 | 0 | same |


---

## Sign-off

Checked by: ______________________  Date: ____________

<!-- ibex-checks sign-off: {"fingerprint":"0af972ef74345d61e9f37a7542898c6ff44f432a1685b79ced1f959d6a0f52b2","parts":{"backend/src/GameSpecificExporter.ts":"e8bd5fa2f10d9acf160a4d5f00a1bd456af3cd7098c17b27112f58824ac99d0f","backend/src/GameSpecificInstance.ts":"1b1856dd1d3c70f5c53e20df8fd1bef749658790365e0d1dd67f6aee79fc9f24","backend/src/GameSpecificLoader.ts":"a5284c15780d340407272575b2d99072d8185441e985413ec9cfb4cadd5093e0","backend/src/automata/index.ts":"d9c89ec230535c710103852346917acac57b6f8c6bc25d08a532283bcc663679","backend/src/checkConfiguration.ts":"697ca5d0193cc8e49021d32fa9b22b4729a3bf391de420da784da87756ed7055","backend/src/components/decision/DecideHandler.ts":"40793dee58b53f0a33c9ad416738121c15ed035d74afbbfadd1318243f7231b2","backend/src/components/decision/DecisionLoader.ts":"e4c79e2a6e42f45fcc0458928c635d04aea4cbc749692aa484fd3ebce1f1ae09","backend/src/components/decision/DecisionRuntime.ts":"f803fe574c7c1c0482c7155348f1c84179ecf558eb94de7bd3d54ab26a95a584","backend/src/components/results/ResultsLoader.ts":"f3522e6c2759c5b8196e12adaa48de33b908026baebcda7bf748c7409afc1235","backend/src/components/results/ResultsRuntime.ts":"1d9aa19f60cfa0f095eb85fcbbd81ae55e37a5cbd4f6f7f9d95d7e46abd72135","backend/src/hooks/DecisionAfterPhaseHook.ts":"dc1096bf7fd2f19b588a3a63003e1a62cf36f012de62a1b92092471a31b3d926","backend/src/hooks/DecisionPhaseBeginningHook.ts":"7662df45f3447f2eaf7715e95004cd9e45f3055403cdcc59a05ec7dac05e9057","backend/src/hooks/ResultsPhaseBeginningHook.ts":"ce9b352cb30c716fab1320fe07ccbaaea17163a37c5ae0f99561c1e58bfd60f7","backend/src/hooks/RoundBeginningHook.ts":"e56f053189d2eed811d07db93ddc817c0a767a2759ebf2ce4c0a9ed76dee2133","backend/src/index.ts":"cf480c1bc0c2c84ecb57208c7942a3cbca24ce40b1ec4f326b1ab40925129240","backend/src/kit/game.ts":"cc4886d005b5fe9ffe5a03d13bc5a951f5b833415a2613f6a78f72b241898916","backend/src/kit/seen.ts":"1b0de109ea32ced60133311261cd9433ae61cf9aefe00a4fbaffdb2f58cf13e6","backend/src/kit/types.ts":"dd52ef87f40ae7f4957916a885d8fb92a8dc5339c161921cf85fae56d1eae3c5","backend/src/kit/view.ts":"fd9d8a7eae1e51a6bf4cd2a9555d05e41382fa6884338bd19fa6bdeea78dc8d9","backend/src/rules.ts":"fd676a9cdbd40c109904f7cd6cd3a60f47b16230cb0a07b18eed22777e05d7b3","checks/oracle.mjs":"a60878daab5a6ffb0dfcab35fff3dd57b8ee957250ef0b1f4fb904ab4ff20406","contract: introduction":"6e4432c6421fa17317d57a90d13d55d927c687e5693a5c85097f4fdd526e562a","contract: results":"d3f2f2f672dbd121fed59473532e20c1f6353ca72575016caa854b596045a819","contract: trading":"2a29c5e0d838898a1d04a940051694b6dbb3e0edee393345fead40728815f8dd"}} -->
