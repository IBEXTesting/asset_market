# Check report: Asset market, phase introduction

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

## Checks: all pass

| Group | Check | Result | Detail |
|---|---|---|---|
| 1 Paperwork | Plan approved | pass | by Makig on 2026-12-10 |
| 1 Paperwork | Contract complete | pass | all 12 fields filled in |
| 2 Schemas | ibex validate (structure, references) | pass |  |
| 2 Schemas | Manifest and examples agree | pass | 3 phases, 2 examples |
| 3 Build | npm run build (types, screens) | pass | 6.8 s |
| 4 Determinism | No chance, clock or kept state in the mechanics | pass | backend/src scanned |
| 4 Determinism | Replays twice the same | pass | ibex replay played the record twice with one outcome |
| 5 Phase alone | introduction.test.ts | pass | 23 test(s) pass |
| 6 Edge cases | Hand-written cases | pass | introduction.test.ts plays scripted cases |
| 7 Who sees what | Hidden values stay hidden: introduction | pass | checked by draws.test.ts |
| 8 Regression | Replay matches the committed outcome | pass |  |
| 8 Regression | npm test (every test) | pass | 107 tests in 9 files pass |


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


**Results of earlier rounds handed in:** 1 round(s).


**Messages from players**, in the order the server received them:

| Order | Game time (ms) | Player | Message | Content | Server's answer |
|---|---|---|---|---|---|
| 1 | 39 | P1 | ready | (empty) | handled |
| 2 | 39 | P2 | ready | (empty) | handled |
| 3 | 39 | P3 | ready | (empty) | handled |
| 4 | 39 | P4 | ready | (empty) | handled |


The phase ended: {"by":"rules","gametime":39,"after":4}.


### Game

Phase **introduction**, round 2. The rule: the phase's whole contract, as docs/dev/phases.md states it:

|  | Contract |
|---|---|
| Purpose | Each player reads the instructions with this session's numbers and their own role, then confirms they are ready. Full instructions in round 1; from round 2 a short screen (round, role, balance) |
| Components | `standard:ready` |
| Players send | `ready` (each player; a repeat is harmless) |
| Server sends | `ready-received {readyCount, totalExpected}` to everyone |
| Stores | `standard:ready`: the players who are ready |
| Ends when | every player is ready (no timer) |
| Reads | the configuration (rounds, numbers); each seat's role; the last round's results (balances) |
| Writes for later phases | `computed.own`: each player's role and balance at the start of the round |
| Each player may see | the rules; the possible dividends; the number of periods; the period; their own balance. Other traders' holdings are left off the screen for simplicity. **Not** the drawn dividends (draws.test.ts) |
| Automata | every strategy sends `ready` at once |
| Test | `backend/tests/game/introduction.test.ts` |
| Status | agreed by Makig on 2026-12-10, per Makig's request to match the spec; review pending |


### Outputs

**Written for later phases** (in `properties.computed`): every value this phase writes, with its value before and after the phase. `own` is read next by the results phase. `own` is written before the phase starts (by a hook, as the contract says), so the values are the same before and after.

| Value | Player | Before this phase | After this phase |
|---|---|---|---|
| own.role | P1 | trader | trader |
| own.balance | P1 | 0 | 0 |
| own.private.startCash | P1 | 600 | 600 |
| own.private.startShares | P1 | 3 | 3 |
| own.role | P2 | trader | trader |
| own.balance | P2 | 0 | 0 |
| own.private.startCash | P2 | 600 | 600 |
| own.private.startShares | P2 | 3 | 3 |
| own.role | P3 | trader | trader |
| own.balance | P3 | 0 | 0 |
| own.private.startCash | P3 | 600 | 600 |
| own.private.startShares | P3 | 3 | 3 |
| own.role | P4 | trader | trader |
| own.balance | P4 | 0 | 0 |
| own.private.startCash | P4 | 600 | 600 |
| own.private.startShares | P4 | 3 | 3 |


**Sent by the server**, in order:

| Order | To | Message | Content |
|---|---|---|---|
| 1 | all | phase-transition | {"round":2,"phase":"introduction"} |
| 2 | all | ready-received | {"readyCount":1,"totalExpected":4} |
| 3 | all | ready-received | {"readyCount":2,"totalExpected":4} |
| 4 | all | ready-received | {"readyCount":3,"totalExpected":4} |
| 5 | all | ready-received | {"readyCount":4,"totalExpected":4} |


**What each player was shown at the phase's end.** "(own)" stands for the viewing player's own number. A "-" means that player was not shown the value. Compare with "Each player may see" above.


Components:

| Value | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| standard:ready.readyPlayers | 1, 2, 3, 4 | 1, 2, 3, 4 | 1, 2, 3, 4 | 1, 2, 3, 4 |
| standard:ready.totalExpected | 4 | 4 | 4 | 4 |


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

<!-- ibex-checks sign-off: {"fingerprint":"d1344ebf37488624534c108524dfec0022d96575624a72625cfe10b9cf14a4e8","parts":{"backend/src/hooks/RoundBeginningHook.ts":"e56f053189d2eed811d07db93ddc817c0a767a2759ebf2ce4c0a9ed76dee2133","backend/src/kit/game.ts":"cc4886d005b5fe9ffe5a03d13bc5a951f5b833415a2613f6a78f72b241898916","backend/src/kit/types.ts":"dd52ef87f40ae7f4957916a885d8fb92a8dc5339c161921cf85fae56d1eae3c5","backend/src/kit/view.ts":"fd9d8a7eae1e51a6bf4cd2a9555d05e41382fa6884338bd19fa6bdeea78dc8d9","backend/src/rules.ts":"fd676a9cdbd40c109904f7cd6cd3a60f47b16230cb0a07b18eed22777e05d7b3","contract":"6e4432c6421fa17317d57a90d13d55d927c687e5693a5c85097f4fdd526e562a"}} -->
