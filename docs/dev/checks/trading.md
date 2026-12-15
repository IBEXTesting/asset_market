# Check report: Asset market, phase trading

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

## Checks: 1 flagged

| Group | Check | Result | Detail |
|---|---|---|---|
| 1 Paperwork | Plan approved | pass | by Makig on 2026-12-10 |
| 1 Paperwork | Contract complete | pass | all 12 fields filled in |
| 1 Paperwork | Sign-off: introduction | **FLAGGED** | docs/dev/checks/introduction.md is not signed off |
| 2 Schemas | ibex validate (structure, references) | pass |  |
| 2 Schemas | Manifest and examples agree | pass | 3 phases, 2 examples |
| 3 Build | npm run build (types, screens) | pass | 10.3 s |
| 4 Determinism | No chance, clock or kept state in the mechanics | pass | backend/src scanned |
| 4 Determinism | Replays twice the same | pass | ibex replay played the record twice with one outcome |
| 5 Phase alone | trading.test.ts | pass | 22 test(s) pass |
| 6 Edge cases | Hand-written cases | pass | trading.test.ts plays scripted cases |
| 7 Who sees what | Hidden values stay hidden: trading | pass | checked by noninterference.test.ts |
| 8 Regression | Replay matches the committed outcome | pass |  |
| 8 Regression | npm test (every test) | pass | 107 tests in 9 files pass |


---

## Round 2

Round 2 stands for the phase: the first round that receives what an earlier round carried over. Messages: 4 x decide (handled); ended by rules.

### Inputs

**Handed in by earlier phases** (`properties.computed`):

| Value | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| own.role | trader | trader | trader | trader |
| own.balance | 0 | 0 | 0 | 0 |
| own.private.startCash | 600 | 600 | 600 | 600 |
| own.private.startShares | 3 | 3 | 3 | 3 |


**Results of earlier rounds handed in:** 1 round(s).


**Messages from players**, in the order the server received them:

| Order | Game time (ms) | Player | Message | Content | Server's answer |
|---|---|---|---|---|---|
| 1 | 42 | P1 | decide | {"value":[108,1,0,0]} | handled |
| 2 | 43 | P2 | decide | {"value":[119,1,0,0]} | handled |
| 3 | 44 | P3 | decide | {"value":[0,0,91,1]} | handled |
| 4 | 44 | P4 | decide | {"value":[124,1,0,0]} | handled |


The phase ended: {"by":"rules","gametime":44,"after":4}.


### Game

Phase **trading**, round 2. The rule: the phase's whole contract, as docs/dev/phases.md states it:

|  | Contract |
|---|---|
| Purpose | Every trader submits one order, a bid or an ask with a price per share and a number of shares, or none, at the same time |
| Components | `game:components/decision`, `standard:phase_timeout` |
| Players send | `decide {value}`: four whole numbers [bid price, bid shares, ask price, ask shares] from 0 to the highest price; one side filled in, or none, once. Refused with a reason: by a player who does not decide here ("not yours to decide"), a second time ("already decided"), not whole numbers, outside 0 to the highest price ("out of range"), not exactly four ("wrong number of entries"). The screen does not let a trader send both sides, a price without a number of shares, a bid they cannot pay or an ask for more shares than they hold; were such an order sent, it would not count (both sides: only the bid) |
| Server sends | `decision-confirmed {value}` to the decider; `decision-refused {reason}` to the sender; `decision-progress {decided}` (who has decided, not what) to everyone |
| Stores | `DecisionState`: the deciders (every trader), who has decided, each decider's limit and context, each decision with its game time |
| Ends when | every trader has submitted, or the timer (60 s in Play) |
| Reads | each trader's cash and shares (the last period's results, or the start), the period, the fundamental value (when shown), the last trade price |
| Writes for later phases | `computed.decisions.trading`: each decider's decision, or null when none in time (no bid and no ask) |
| Each player may see | each trader: their own cash and shares, the fundamental value (when shown), the last price, what their cash and shares allow, their own order, and how many have submitted; **not** another trader's orders before the results (the spec's sealed call market) |
| Automata | each bot orders one share. trader_fundamental values a share at the fundamental value: asks it when it holds a share and the last price (the fundamental value before any trade) is above it, else bids 0.9 × it; trader_momentum (Caginalp, Porter & Smith 2000) expects the last price change to repeat (last price + last change): bids 1.05 × that while prices rise or stay level (0.6 × the fundamental value before any trade; not in the last period), asks 0.95 × that once they fall; trader_noise (zero intelligence, Gode & Sunder 1993) anchored on the last price (0.6 × the fundamental value before any trade): in each period, by a fixed draw from its seat, the period and the dividends paid so far (so sessions differ, and a replay is the same), asks or bids at 70% to 130% of it; trader_speculator bids 1.1 × the last price (0.7 × the fundamental value before any trade) until 3 periods before the end, then asks 0.9 × the fundamental value. Bots work the fundamental value out from the dividends, so they trade the same when it is hidden. Every bid is capped by the bot's cash and the highest price |
| Test | `backend/tests/game/trading.test.ts` |
| Status | agreed by Makig on 2026-12-10, per Makig's request to match the spec; review pending |


### Outputs

**Written for later phases** (in `properties.computed`): every value this phase writes, with its value before and after the phase. `decisions` is read next by the results phase.

| Value | Player | Before this phase | After this phase |
|---|---|---|---|
| decisions.trading | P1 | (not set) | 108, 1, 0, 0 |
| decisions.trading | P2 | (not set) | 119, 1, 0, 0 |
| decisions.trading | P3 | (not set) | 0, 0, 91, 1 |
| decisions.trading | P4 | (not set) | 124, 1, 0, 0 |


**Sent by the server**, in order:

| Order | To | Message | Content |
|---|---|---|---|
| 1 | all | set-timer | (empty) |
| 2 | all | phase-transition | {"round":2,"phase":"trading"} |
| 3 | P1 | decision-confirmed | {"value":[108,1,0,0]} |
| 4 | all | decision-progress | {"decided":[1]} |
| 5 | P2 | decision-confirmed | {"value":[119,1,0,0]} |
| 6 | all | decision-progress | {"decided":[1,2]} |
| 7 | P3 | decision-confirmed | {"value":[0,0,91,1]} |
| 8 | all | decision-progress | {"decided":[1,2,3]} |
| 9 | P4 | decision-confirmed | {"value":[124,1,0,0]} |
| 10 | all | decision-progress | {"decided":[1,2,3,4]} |


**What each player was shown at the phase's end.** "(own)" stands for the viewing player's own number. A "-" means that player was not shown the value. Compare with "Each player may see" above.


Components:

| Value | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| game:components/decision.deciders | 1, 2, 3, 4 | 1, 2, 3, 4 | 1, 2, 3, 4 | 1, 2, 3, 4 |
| game:components/decision.decided | 1, 2, 3, 4 | 1, 2, 3, 4 | 1, 2, 3, 4 | 1, 2, 3, 4 |
| game:components/decision.limits.(own).kind | integers | integers | integers | integers |
| game:components/decision.limits.(own).min | 0 | 0 | 0 | 0 |
| game:components/decision.limits.(own).max | 1000 | 1000 | 1000 | 1000 |
| game:components/decision.limits.(own).count | 4 | 4 | 4 | 4 |
| game:components/decision.context.(own).period | 2 | 2 | 2 | 2 |
| game:components/decision.context.(own).periods | 6 | 6 | 6 | 6 |
| game:components/decision.context.(own).fundamentalValue | 120 | 120 | 120 | 120 |
| game:components/decision.context.(own).lastPrice | 113 | 113 | 113 | 113 |
| game:components/decision.context.(own).cash | 727 | 780 | 833 | 780 |
| game:components/decision.context.(own).shares | 4 | 3 | 2 | 3 |
| game:components/decision.decisions.(own).value | 108, 1, 0, 0 | 119, 1, 0, 0 | 0, 0, 91, 1 | 124, 1, 0, 0 |
| standard:phase_timeout.expired | no | no | no | no |


Computed properties:

| Value | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| totalRounds | 6 | 6 | 6 | 6 |
| own.(own).role | trader | trader | trader | trader |
| own.(own).balance | 0 | 0 | 0 | 0 |
| own.(own).private.startCash | 600 | 600 | 600 | 600 |
| own.(own).private.startShares | 3 | 3 | 3 | 3 |


---

## The other rounds

Rounds 1, 3, 4, 5 and 6: the same messages and the same rule as round 2, on other numbers. Checked automatically (checks 5, 8 and 9), not shown.

---

## Sign-off

Checked by: ______________________  Date: ____________

<!-- ibex-checks sign-off: {"fingerprint":"12c362a30d2bbf64dc3e32d89830f10e0ed73e723ffb016782639f5c8cb4c2f8","parts":{"backend/src/components/decision/DecideHandler.ts":"40793dee58b53f0a33c9ad416738121c15ed035d74afbbfadd1318243f7231b2","backend/src/components/decision/DecisionLoader.ts":"e4c79e2a6e42f45fcc0458928c635d04aea4cbc749692aa484fd3ebce1f1ae09","backend/src/components/decision/DecisionRuntime.ts":"f803fe574c7c1c0482c7155348f1c84179ecf558eb94de7bd3d54ab26a95a584","backend/src/kit/game.ts":"cc4886d005b5fe9ffe5a03d13bc5a951f5b833415a2613f6a78f72b241898916","backend/src/kit/types.ts":"dd52ef87f40ae7f4957916a885d8fb92a8dc5339c161921cf85fae56d1eae3c5","backend/src/kit/view.ts":"fd9d8a7eae1e51a6bf4cd2a9555d05e41382fa6884338bd19fa6bdeea78dc8d9","backend/src/rules.ts":"fd676a9cdbd40c109904f7cd6cd3a60f47b16230cb0a07b18eed22777e05d7b3","contract":"2a29c5e0d838898a1d04a940051694b6dbb3e0edee393345fead40728815f8dd"}} -->
