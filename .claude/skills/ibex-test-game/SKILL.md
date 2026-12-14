---
name: ibex-test-game
description: Test an ibex game by playing it live with automata, recording it, and replaying the record - write the all-automata instance, live and replay tests, outcomes, phase boundaries and hand-written scripts, and keep the game deterministic. Use when building or changing any phase, when a test fails after a change, and before telling the researcher something works.
---

# Testing: play live, record, replay

Producing game logs and testing against them **is part of building every
phase**, not an extra at the end. Never tell the researcher that something
works because it compiles: show it with a game played by automata, and keep
that game as a test.

Two modes, both from `@ibex-tudelft/ibex-core/testing` (full reference:
`IBEX_DOCS/recorder-and-replay.md`):

- **Live**: `playLive(projectBench(), config)` plays a real game, automata in
  every seat, timers included, and returns what every player was sent plus a
  **record** (the players' messages, phase by phase, with the game's
  configuration). Use it to try a phase, to demonstrate a point, and for
  timing. Live tests go in `backend/tests/e2e/` (`npm run test:e2e`).
- **Replay**: `replay(projectBench(), record)` replays a record at full speed:
  no timers, no network, every recorded message sent in order whatever the
  server answers. These are the functional tests (`npm test`), and what
  `npm run certify` runs: certifying the game, which a release requires.

`projectBench()` sets the test up exactly like the server: the game through
`register()` in `backend/src/index.ts`, its schemas, and the standard
libraries. The starter game's tests are a small example of the whole
pattern: its recorded game (`backend/tests/game/fixtures/`), the live
test that records it (`backend/tests/e2e/live.test.ts`), one test per
phase (`introduction.test.ts`, `results.test.ts`) and the whole game
(`game.test.ts`). Adapt them as the real game's phases get built.

## Testing a phase, step by step (`ibex-build-phase`, step 6)

1. **Automata.** Give every role an automaton layer for the new phase
   (`IBEX_DOCS/automaton.md`), so a game can run with no human. Prefer
   simple, fixed strategies that make the point you want to show (e.g.
   "always cooperate" vs "always defect").
2. **The all-automata instance**, `shared/examples/automata.json`
   (the starter game has one): automata in every seat, short timers, one or
   two rounds, listed in the game manifest's `examples[]`. It is the **Run**
   example on the server's game page and the input of `npx ibex run`. The
   live test reads this file as it is, so the tests, the server and the
   researcher look at the same game. (For another test case, e.g. another
   mix of strategies, copy it and change only what the case is about.)
3. **Play it live and record it.** Write a live test in
   `backend/tests/e2e/live.test.ts` that calls
   `playLive(projectBench(), <the instance file's JSON>)` and, when
   `IBEX_RECORD=1`, writes `live.record` to
   `backend/tests/game/fixtures/<case>.record.json`. Run
   `IBEX_RECORD=1 npm run test:e2e`. The live test also compares
   the new recording with the committed one: this is what tells you later
   that a change altered the game. (`IBEX_RECORD=1 …` is for bash, macOS,
   Linux and WSL; in Windows PowerShell:
   `$env:IBEX_RECORD="1"; npm run test:e2e`, then
   `Remove-Item Env:IBEX_RECORD`.)
4. **Produce the expected outcome and the boundaries:**
   `npx ibex replay backend/tests/game/fixtures/<case>.record.json --boundaries`
   writes, next to it, `<case>.outcome.json` (for every phase, what was sent
   to whom and each player's state at the phase's end, plus the results) and
   `<case>.boundaries.json` (the server's state just before and just after
   every phase). **The boundaries are the fixed data the phases hand to one
   another**: what each phase was given by the phase before it, and what it
   handed on. Commit both files with the record. **Read the outcome.** Check
   it shows exactly what you claim (payoffs, who sees what), and show the
   researcher the relevant part in plain words.
5. **Test this phase on its own**, in `backend/tests/game/<phase>.test.ts`
   (one file per phase; the starter game has `introduction.test.ts` and
   `results.test.ts`). It starts the game directly at the phase, from the state
   the previous phase handed over, as committed, plays only this phase's
   recorded messages, and stops:
   `replayPhase(bench, { record, phase, state: boundaryOf(boundaries, phase).before })`.
   Check that it hands on what the full game did,
   `normalize(stateAfter)` equal to `normalize(boundaryOf(…).after)`, then a few
   readable checks of the phase's contract on the run's `observation`: how it
   ends, what it passes on, and above all **what each player may and may not
   see** (`observation.received(player, phase)`, `atEnd(phase, player)`,
   `valuesUnder(payload, key)` for "never sent" checks). The researcher reads
   these to trust the game. Because each phase's test depends only on its own
   messages and on fixed data, a fault in one phase fails that phase's test
   only, and the phases are tested in the order they are built: **build and
   test a phase only once the phases before it pass, and their boundaries are
   committed**. **A phase may read only what the state handed to it contains**
   (`gameState.properties`, `results`): never keep data between phases in a
   hook's own fields or in module variables; the phase's test fails if you do.
   You can also hand it a `state` written by hand, for a case a played game
   rarely reaches (e.g. everyone abstained). What runs after the last phase
   (a `gameEnd` hook) is tested the same way: call it with the last phase's
   committed "after" state.
6. **Test the whole game, too**, in `backend/tests/game/game.test.ts`:
   `expectSameOutcome(outcomeOf(await replay(bench, record)), readOutcome(file))`
   replays every phase in a row (it compares what was played and leaves out
   the game's full name, which depends on where the game sits), as the server plays them: the integration
   check, which catches what the phases' tests cannot (e.g. a phase that
   hands on a state the next one was not tested with).
7. **Write scripts by hand for the cases live games rarely reach** (a
   resubmission, a refused order, an exact sequence of trades, everyone
   abstaining): `script(config).round(phase("introduction", send(1,
   "standard:ready", "ready"), …), phase("decision", …), phase("results")).build()`
   gives a record to replay like a recorded one.
   List every phase the game plays, in order, even one where nobody sends
   anything; a phase whose messages do not end it ends as if its timer ran out.
   To look at a phase while it is still live (a player's snapshot mid-phase, or
   with a state you set by hand), pass `replay(bench, record, { afterEvent,
   atPhaseEnd })`; `observation.serverStateAtClose(phase, component)` gives a
   component's unfiltered state when the phase closed (e.g. a market's order
   log).
8. **Run `npm test`.** Commit the record, the outcome, the boundaries and the
   tests with the phase. (`writeFixtures(bench, record, base)` writes
   `<base>.record.json`, `.outcome.json` and `.boundaries.json` in one step, e.g.
   from the live test when `IBEX_RECORD=1`.)

The official collection's `prisoner_dilemma` has a complete example
(`backend/tests/prisoner_dilemma/`, `backend/tests/e2e/`).

## When a test fails after a change

- If the change was **not meant** to alter the game, the code is wrong: fix it.
- If it **was** meant to (a new rule, a changed payoff), the recording is
  stale: play the game live again (`IBEX_RECORD=1 npm run test:e2e`,
  which rewrites the record, the outcome and the boundaries), **explain the
  outcome's diff to the researcher**, and commit only once they agree it is
  the intended change. The phases after the changed one are then tested from
  the new boundaries: run `npm test` and read their failures too. Never edit
  a record, an outcome or the boundaries by hand to make a test pass.
- **After the workspace upgrades ibex**, certify the game again (`npm run
  certify`) before releasing it. A replay that fails for no reason in the
  game's code means the engine changed: re-record live, explain the
  difference to the researcher; `npx ibex release` then records the new
  ibex in `game.yaml`'s `setup.ibex.certified` (a version certified by hand
  in another workspace is added to it by hand).

## Keep games deterministic: no time, no randomness in the outcome

The rule and its list of forbidden calls are in CLAUDE.md, "Deterministic
mechanics": the mechanics are deterministic, the players need not be.
Replay tests check function only. They deliberately ignore time and chance:

- **Randomness:** never draw random values during play (`Math.random()` in a
  handler, hook or loader). Draw them **in advance** and give them to the
  game as data: a datasource (inline, a file, or a prebuilt one by internal
  id) or values in the instance configuration. Automata may be random: their
  choices are recorded, so the replay repeats them.
- **Time:** never let an outcome depend on the clock (`Date.now()`, how long
  a player took). Timers are fine: a replay ends a timed phase or turn at once,
  exactly as its timer would have. Assertions about durations belong in live
  tests only (`backend/tests/e2e/`).
- **Outside services:** never call one from the mechanics (HTTP, an AI
  model, a database, a file). What the game needs from outside comes through
  a datasource, whose values the record keeps; an AI that acts is a player.
- `npx ibex replay` replays every record twice and **refuses** (exit code 2,
  no outcome written) when the two replays disagree. If that happens, find
  the time or randomness in the game and remove it; do not work around it.

## Limits to know

- **Databases:** tests never use a live database. A game with `db`
  datasources gets its rows in memory, keyed by internal id (or database
  id): `projectBench({ datasources: { "standard:dam/session_1_no_project": {
  distribution, scope, data, trainingData } } })`, and
  `npx ibex replay … --datasources rows.json`. The rows of a prebuilt
  datasource are its file (e.g. ibex-std's
  `examples/components/dam/datasources/<name>.json`).
- **Datasource files** referenced by a recorded game must still be present and
  unchanged; `ibex replay` checks they exist.
- **Not recorded:** `join` and `get-snapshot` (they change no game state).
  `turn-done` and turns that ran out of time **are** recorded and replayed.
- **The start of a phase differs between live and replay:** in a live game,
  automata answer inside the phase's announcement, before the start-of-phase
  snapshot is pushed. Compare phase **ends** (`atEnd`), not starts.
- **The record format is not versioned.** After an ibex upgrade, if a replay
  fails for no reason in the game's code, re-record live.
- **LLM agents** are not repeatable: a game they played replays fine (their
  messages are in the record), but playing it again produces a different
  record. Use fixed automata for test recordings.
- **Recording real sessions:** a server set to record writes every game it
  runs; `npx ibex replay` gives its outcome, so a session played by people can
  become a regression test too.
