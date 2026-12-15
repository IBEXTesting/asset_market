# Check report: Asset market, phase results

The checks after this phase was built, then what the recorded test game did in it, **inputs, then the game's rule, then the outputs**, for one round that stands for the phase (the other rounds are checked automatically). Checks ran on 2026-12-11. Flagged checks do not stop the next phase: fix them, or write why they are accepted, before you sign off.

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

## Checks: 2 flagged

| Group | Check | Result | Detail |
|---|---|---|---|
| 1 Paperwork | Plan approved | pass | by Makig on 2026-12-10 |
| 1 Paperwork | Contract complete | pass | all 12 fields filled in |
| 1 Paperwork | Sign-off: introduction | **FLAGGED** | docs/dev/checks/introduction.md is not signed off |
| 1 Paperwork | Sign-off: trading | **FLAGGED** | docs/dev/checks/trading.md is not signed off |
| 2 Schemas | ibex validate (structure, references) | pass |  |
| 2 Schemas | Manifest and examples agree | pass | 3 phases, 2 examples |
| 3 Build | npm run build (types, screens) | pass | 7.2 s |
| 4 Determinism | No chance, clock or kept state in the mechanics | pass | backend/src scanned |
| 4 Determinism | Replays twice the same | pass | ibex replay played the record twice with one outcome |
| 5 Phase alone | results.test.ts | pass | 25 test(s) pass |
| 6 Edge cases | Hand-written cases | pass | results.test.ts plays scripted cases |
| 7 Who sees what | Hidden values stay hidden: results | pass | the contract hides nothing in this phase |
| 8 Regression | Replay matches the committed outcome | pass |  |
| 8 Regression | npm test (every test) | pass | 107 tests in 9 files pass |
| 9 Payoffs | Rule oracle | pass | 6 round(s) follow the rule |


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

## Round 2

Round 2 stands for the phase: the first round that receives what an earlier round carried over. Messages: 4 x ready (handled); ended by rules.

### Inputs

**Handed in by earlier phases** (`properties.computed`):

| Value | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| own.role | trader | trader | trader | trader |
| own.balance | 0 | 0 | 0 | 0 |
| own.private.startCash | 600 | 600 | 600 | 600 |
| own.private.startShares | 3 | 3 | 3 | 3 |
| decisions.trading | 108, 1, 0, 0 | 119, 1, 0, 0 | 0, 0, 91, 1 | 124, 1, 0, 0 |


**Results of earlier rounds handed in:** 1 round(s).


**Messages from players**, in the order the server received them:

| Order | Game time (ms) | Player | Message | Content | Server's answer |
|---|---|---|---|---|---|
| 1 | 53 | P1 | ready | (empty) | handled |
| 2 | 54 | P2 | ready | (empty) | handled |
| 3 | 54 | P3 | ready | (empty) | handled |
| 4 | 54 | P4 | ready | (empty) | handled |


The phase ended: {"by":"rules","gametime":54,"after":4}.


### Game

Phase **results**, round 2. The rule: the phase's whole contract, as docs/dev/phases.md states it:

|  | Contract |
|---|---|
| Purpose | Everyone sees the clearing price and volume, all bids and asks (without names), the dividend, and their own order, trades, dividends, holdings, wealth and return; after the last period, their final cash-out |
| Components | `game:components/results`, `standard:ready`, `standard:phase_timeout` |
| Players send | `ready` (each player; a repeat is harmless) |
| Server sends | the snapshot with the settled round as the player may see it; `ready-received {readyCount, totalExpected}` to everyone |
| Stores | `ResultsState.settled`: public (period, fundamental value (when shown), price, volume, dividend, all bids and asks; the bubble measures RAD, amplitude, duration and turnover so far (researchers only)); each player's side, orderPrice, orderShares, bought, sold, dividendReceived, dividends (so far), cash, shares, wealth, periodReturn, payoff and balance |
| Ends when | every player is ready, or the timer |
| Reads | `computed.decisions` of trading; each player's balance (`computed.own`); the configuration |
| Writes for later phases | appends the settled round to `results`; the next round's balances start from it |
| Settles | an order counts only with both its numbers, a bid only with cash for all its shares, an ask only with that many shares, and only one side (the bid when both). Every share bid for (highest first) is matched with every share offered (lowest first; ties by player number) while bid ≥ ask; the price is the middle (rounded) of the last matched pair; each matched buyer pays it per share, each seller receives it. Then every share pays the period's dividend. Wealth = cash + shares × the period's price (the last price when nothing traded; the fundamental value before any trade), and 0 for shares after the last period; return = the change in wealth (from cash + shares × the first fundamental value at the start). Payoff = the final cash-out: 0 until the last period, then the cash |
| Each player may see | everyone: the price, the volume, the dividend, the fundamental value (when shown) and all bids and asks without names; their own order, trades, dividends, cash, shares, wealth and return; their own price and wealth history (tables, and charts on wide screens). Other traders' holdings are left off the screen; the bubble measures are for the researcher |
| Automata | every strategy sends `ready` at once |
| Test | `backend/tests/game/results.test.ts` |
| Status | agreed by Makig on 2026-12-10, per Makig's request to match the spec; review pending |


### Outputs


**The round's result, settled by this phase** (in `results`): read next by no later phase; after the last round it is the game's result.

| Value | Result |
|---|---|
| public.period | 2 |
| public.fundamentalValue | 120 |
| public.fundamentalValueShown | yes |
| public.price | 108 |
| public.volume | 1 |
| public.dividend | 8 |
| public.bids | 124x1, 119x1, 108x1 |
| public.asks | 91x1 |
| public.rad | 0.16 |
| public.amplitude | -12 |
| public.duration | 0 |
| public.turnover | 0.17 |

| Field | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| side | bid | bid | ask | bid |
| orderPrice | 108 | 119 | 91 | 124 |
| orderShares | 1 | 1 | 1 | 1 |
| bought | 0 | 0 | 0 | 1 |
| sold | 0 | 0 | 1 | 0 |
| dividendReceived | 32 | 24 | 8 | 32 |
| dividends | 272 | 204 | 128 | 212 |
| cash | 759 | 804 | 949 | 704 |
| shares | 4 | 3 | 1 | 4 |
| wealth | 1191 | 1128 | 1057 | 1136 |
| periodReturn | 12 | 9 | -2 | 17 |
| payoff | 0 | 0 | 0 | 0 |
| balance | 0 | 0 | 0 | 0 |


**Sent by the server**, in order:

| Order | To | Message | Content |
|---|---|---|---|
| 1 | all | set-timer | (empty) |
| 2 | all | phase-transition | {"round":2,"phase":"results"} |
| 3 | all | ready-received | {"readyCount":1,"totalExpected":4} |
| 4 | all | ready-received | {"readyCount":2,"totalExpected":4} |
| 5 | all | ready-received | {"readyCount":3,"totalExpected":4} |
| 6 | all | ready-received | {"readyCount":4,"totalExpected":4} |


**What each player was shown at the phase's end.** "(own)" stands for the viewing player's own number. A "-" means that player was not shown the value. Compare with "Each player may see" above.


Components:

| Value | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| game:components/results.settled.public.period | 2 | 2 | 2 | 2 |
| game:components/results.settled.public.fundamentalValue | 120 | 120 | 120 | 120 |
| game:components/results.settled.public.fundamentalValueShown | yes | yes | yes | yes |
| game:components/results.settled.public.price | 108 | 108 | 108 | 108 |
| game:components/results.settled.public.volume | 1 | 1 | 1 | 1 |
| game:components/results.settled.public.dividend | 8 | 8 | 8 | 8 |
| game:components/results.settled.public.bids | 124x1, 119x1, 108x1 | 124x1, 119x1, 108x1 | 124x1, 119x1, 108x1 | 124x1, 119x1, 108x1 |
| game:components/results.settled.public.asks | 91x1 | 91x1 | 91x1 | 91x1 |
| game:components/results.settled.players.(own).side | bid | bid | ask | bid |
| game:components/results.settled.players.(own).orderPrice | 108 | 119 | 91 | 124 |
| game:components/results.settled.players.(own).orderShares | 1 | 1 | 1 | 1 |
| game:components/results.settled.players.(own).bought | 0 | 0 | 0 | 1 |
| game:components/results.settled.players.(own).sold | 0 | 0 | 1 | 0 |
| game:components/results.settled.players.(own).dividendReceived | 32 | 24 | 8 | 32 |
| game:components/results.settled.players.(own).dividends | 272 | 204 | 128 | 212 |
| game:components/results.settled.players.(own).cash | 759 | 804 | 949 | 704 |
| game:components/results.settled.players.(own).shares | 4 | 3 | 1 | 4 |
| game:components/results.settled.players.(own).wealth | 1191 | 1128 | 1057 | 1136 |
| game:components/results.settled.players.(own).periodReturn | 12 | 9 | -2 | 17 |
| game:components/results.settled.players.(own).payoff | 0 | 0 | 0 | 0 |
| game:components/results.settled.players.(own).balance | 0 | 0 | 0 | 0 |
| standard:ready.readyPlayers | 1, 2, 3, 4 | 1, 2, 3, 4 | 1, 2, 3, 4 | 1, 2, 3, 4 |
| standard:ready.totalExpected | 4 | 4 | 4 | 4 |
| standard:phase_timeout.expired | no | no | no | no |


Computed properties:

| Value | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| totalRounds | 6 | 6 | 6 | 6 |
| own.(own).role | trader | trader | trader | trader |
| own.(own).balance | 0 | 0 | 0 | 0 |
| own.(own).private.startCash | 600 | 600 | 600 | 600 |
| own.(own).private.startShares | 3 | 3 | 3 | 3 |
| decisions.trading.(own) | 108, 1, 0, 0 | 119, 1, 0, 0 | 0, 0, 91, 1 | 124, 1, 0, 0 |


This round's results:

| Value | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| round | 2 | 2 | 2 | 2 |
| settled.public.period | 2 | 2 | 2 | 2 |
| settled.public.fundamentalValue | 120 | 120 | 120 | 120 |
| settled.public.fundamentalValueShown | yes | yes | yes | yes |
| settled.public.price | 108 | 108 | 108 | 108 |
| settled.public.volume | 1 | 1 | 1 | 1 |
| settled.public.dividend | 8 | 8 | 8 | 8 |
| settled.public.bids | 124x1, 119x1, 108x1 | 124x1, 119x1, 108x1 | 124x1, 119x1, 108x1 | 124x1, 119x1, 108x1 |
| settled.public.asks | 91x1 | 91x1 | 91x1 | 91x1 |
| settled.players.(own).side | bid | bid | ask | bid |
| settled.players.(own).orderPrice | 108 | 119 | 91 | 124 |
| settled.players.(own).orderShares | 1 | 1 | 1 | 1 |
| settled.players.(own).bought | 0 | 0 | 0 | 1 |
| settled.players.(own).sold | 0 | 0 | 1 | 0 |
| settled.players.(own).dividendReceived | 32 | 24 | 8 | 32 |
| settled.players.(own).dividends | 272 | 204 | 128 | 212 |
| settled.players.(own).cash | 759 | 804 | 949 | 704 |
| settled.players.(own).shares | 4 | 3 | 1 | 4 |
| settled.players.(own).wealth | 1191 | 1128 | 1057 | 1136 |
| settled.players.(own).periodReturn | 12 | 9 | -2 | 17 |
| settled.players.(own).payoff | 0 | 0 | 0 | 0 |
| settled.players.(own).balance | 0 | 0 | 0 | 0 |


---

## The other rounds

Rounds 1, 3, 4, 5 and 6: the same messages and the same rule as round 2, on other numbers. Checked automatically (checks 5, 8 and 9), not shown.

---

## Sign-off

Checked by: ______________________  Date: ____________

<!-- ibex-checks sign-off: {"fingerprint":"9e8756e06118db2710b1ca4f0fb9b285e6d1cbe40bfaf0d92ec2875d3f3c2439","parts":{"backend/src/components/results/ResultsLoader.ts":"f3522e6c2759c5b8196e12adaa48de33b908026baebcda7bf748c7409afc1235","backend/src/components/results/ResultsRuntime.ts":"1d9aa19f60cfa0f095eb85fcbbd81ae55e37a5cbd4f6f7f9d95d7e46abd72135","backend/src/hooks/ResultsPhaseBeginningHook.ts":"ce9b352cb30c716fab1320fe07ccbaaea17163a37c5ae0f99561c1e58bfd60f7","backend/src/kit/game.ts":"cc4886d005b5fe9ffe5a03d13bc5a951f5b833415a2613f6a78f72b241898916","backend/src/kit/seen.ts":"1b0de109ea32ced60133311261cd9433ae61cf9aefe00a4fbaffdb2f58cf13e6","backend/src/kit/types.ts":"dd52ef87f40ae7f4957916a885d8fb92a8dc5339c161921cf85fae56d1eae3c5","backend/src/kit/view.ts":"fd9d8a7eae1e51a6bf4cd2a9555d05e41382fa6884338bd19fa6bdeea78dc8d9","backend/src/rules.ts":"fd676a9cdbd40c109904f7cd6cd3a60f47b16230cb0a07b18eed22777e05d7b3","contract":"d3f2f2f672dbd121fed59473532e20c1f6353ca72575016caa854b596045a819"}} -->
