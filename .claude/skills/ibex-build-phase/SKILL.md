---
name: ibex-build-phase
description: Build one phase of an ibex game, in order - its contract in docs/dev/phases.md, custom components, schemas, server code, automata, tests, then its screen - then the ibex-checks gate, and mark it done. Use after the game plan is approved, for each phase in turn, and whenever a phase's rules change.
---

# Build one phase at a time (Part B)

Take the phases in this order: introduction first; then the core phase
(where the design risk is); then results; then the rest, each reading what
the earlier ones produce. The starter game's introduction and results are
placeholders: adapt them when you reach them. For each phase:

1. **Contract.** Add the phase's contract to `docs/dev/phases.md` and get the
   researcher's agreement, especially on "Each player may see". <!-- ibex-checks --> When you
   propose it, give the clickable link to `docs/dev/phases.md` (its absolute
   `file:///` URL) in the same message, above the contract:

   ```markdown
   ## <phase>

   | | |
   |---|---|
   | **Purpose** | |
   | **Components** | |
   | **Players send** | message, who, when; what happens to a repeated or invalid one |
   | **Server sends** | message → to whom |
   | **Stores** | component state at the end of the phase |
   | **Ends when** | all acted / timer / an administrator's release / … |
   | **Reads** | what earlier phases handed over (`gameState`), configuration |
   | **Writes for later phases** | what this phase hands on (`computed`, `results`) |
   | **Each player may see** | and may **not** see; what of it is optional on a phone (left out below 600 px, shown on request) |
   | **Automata** | what each strategy does in this phase |
   | **Test** | the test file and case |
   | **Status** | contract agreed / tested / screen done / **done** |
   ```

   The official collection's `prisoner_dilemma` has a worked example of both
   files (`docs/dev/plan.md`, `docs/dev/phases.md`).
2. **Custom components, if any**: clarify their dependencies (same phase
   only), the messages they accept and send (`meta` + `payload`), and their
   state. They live in the game (`shared/schemas/components/<name>/`,
   `shared/manifests/components/<name>/`, `backend/src/components/<name>/`)
   and build on the component framework exported by
   `@ibex-tudelft/ibex-core` (`ComponentLoader`, `ComponentRuntime`,
   `MessageHandler`).
3. **Schemas for this phase only.** Run `npx ibex validate` after each batch
   and `npx ibex generate` to produce the interfaces. Do not define later
   phases' schemas yet: they will be wrong until this phase works. The
   game's configuration schema
   (`shared/schemas/configuration/GameSpecificConfiguration.json`)
   grows with each phase's `phaseConfigurations`. The game's own files are
   `game:…` (`game:components/<name>/…`), ibex's `standard:…`.
4. **Server code**: component runtimes, handlers, hooks, and the phase's
   components in the game's loader (`backend/src/GameSpecificLoader.ts`; the
   standard ones come from `@ibex-tudelft/ibex-std`, e.g. `new DamLoader()`).
   A phase may read only what earlier phases left in `gameState`
   (`properties.computed`, `results`): never keep data between phases in a
   hook's own fields or in module variables. The server code is
   **deterministic** (CLAUDE.md, "Deterministic mechanics"): no randomness,
   no wall clock, no global timers, no outside service; chance is drawn
   beforehand and given as data, time is the game time. Before the phase is
   done, run that section's search and justify or remove each hit.
5. **Automata** for every role in this phase (`IBEX_DOCS/automaton.md`).
   An automaton that acts on its own timer uses the game's clock from its
   factory's context (`context.clock.setTimeout`, `setInterval`), never the
   global `setTimeout`: the game's timers stop while an administrator pauses
   the game. `context.mayAct()` says whether it may act now (its turn, the
   game not paused).

   A phase that waits until an experimenter or a teacher starts what
   follows (people wait in an introduction, then the game starts) has no
   components, or none that end it: an administrator's **release** ends it
   (`POST /games/:id/release`, the `phase_release` module). Every phase is
   releasable unless a component keeps it (`this.preventPhaseRelease()` in
   its handler's `cock()`; `phase_timeout` does when it sets a timer). ibex
   shows no button for it: add one where the administrator follows the game
   (the game's `session` component), calling the route
   (`IBEX_DOCS/guide-backend.md`, "Releasing a phase").
6. **Tests** (`ibex-test-game`): play live and record, write the outcome and
   the boundaries, then **this phase's own test**
   (`backend/tests/game/<phase>.test.ts`), which starts from the state the
   previous phase handed over (its committed boundary) and checks this phase's
   contract, and keep the whole game's replay (`game.test.ts`) passing. Run
   `npm test`. Show the researcher, in plain words, what the recorded game
   demonstrates. The next phase is built on these committed boundaries, so do
   not start it before this phase's test passes.
7. **The phase's screen** (frontend), last, once its mechanics pass: a Vue
   component in `frontend/src/phases/<phase>/`, listed in
   `frontend/src/game.ts`. Run `npm run build` to type-check it. Then check
   it at a phone's size, 360 × 740, and on a wide screen, against
   CLAUDE.md's "Screens on phones" (no sideways scrolling of the page: wide
   things grow downwards, or scroll inside themselves; the optional
   information left out; no chart; controls large enough to tap; the
   numeric keyboard for numbers; what the decision needs next to its
   control); ask the researcher to look at it on their phone too.
8. **Try it by hand.** First look at what the phase produced, with nobody
   playing: `npx ibex run shared/examples/automata.json
   --stop-after <phase>` plays the game live up to the end of the phase and
   writes, under `runs/`, the record, the outcome and `….views.json` (the
   server's state, and what each player was shown when the phase ended). Show
   the researcher the relevant part in plain words. They can do the same on the
   server's game page: **Run** on the all-automata example, with "Stop after"
   set. Then the example with one human seat and automata in the others
   (**Play**); tell the researcher how to start it.
9. **Check gate.** <!-- ibex-checks --> Run `node ../../../tools/ibex-checks/src/cli.mjs gate . <phase>`, fix what it flags,
   show the researcher `docs/dev/checks/<phase>.md` and ask them to sign it
   off (skill `ibex-check-gate`). Whenever you mention the plan, a phase's contract or a check report to the researcher, give it as a clickable link: its absolute `file:///` URL (the gate prints the report's and the plan's) Every time you propose a contract (a phase's contract, the plan, or a change to either) for the researcher's agreement, put its clickable link in that same message, above the contract.
10. **Mark the phase done** in `docs/dev/phases.md`, after the gate, and commit.

## The screen

A phase's screen handles its components' messages through a pure handler and
the `usePhaseComponent` composable, both from `@ibex-tudelft/ibex-std/client`
(`IBEX_DOCS/guide-frontend.md`):

```ts
import { usePhaseComponent, type ComponentHandler } from '@ibex-tudelft/ibex-std/client'
```

Keep the handler (`<Phase>.handlers.ts`) free of Vue, so it can be tested on
its own.

### Turns and refused messages

Every game gets these from the server's player frame, with no work on the
screen:

- **In a turn-based phase** (the game instance's `turnConfiguration` lists
  it), a banner under the header: "Your turn", the time left (when the phase
  sets `turnTimeoutSeconds`) and an **End my turn** button (`turn-done`); or,
  when it is someone else's turn, whose turn it is and its time left (if the
  phase's `visibility` is on; otherwise just "Not your turn"). When the
  player's turn starts, a short chime plays and the banner pulses until they
  click or press a key (the visual cue works with the sound off).
- **A refused message**, sent out of turn (`turn-refused`) or not accepted
  by the component (`message-refused`, e.g. a fractional price), shows a
  short notice instead of nothing happening.

A phase's turns end on the player's **End my turn** by default; the phase
may instead end a turn on the player's first action, or on an accepted one
(`endTurn`), and take its turns from a tape drawn in advance with their
times (`mode: "tape"`): `IBEX_DOCS/turn-based-play.md` § 14.

**What each player is shown** is decided in the game's own instance, when
the components' own filtering is not enough: a `GameSpecificInstance` (a
subclass of ibex-core's `GameInstance`, returned by the loader's
`createInstance`, as in the goods market): `filterPropertiesForPlayer` and
`filterResultsForPlayer` for the snapshot, and `projectMessageForPlayer`
for every message the server sends (`null` withholds it):
`IBEX_DOCS/guide-backend.md` § 1.1.

The screen does one thing: disable the controls whose messages are
turn-gated (the component manifest's `turnBasedClientMessages`, e.g.
`standard:dam`'s `post-order` and `cancel-order`) when it is not the
player's turn:

```ts
import { useTurn } from '@ibex-tudelft/ibex-std/client'
const { notMyTurn } = useTurn()
```

```html
<button :disabled="notMyTurn" @click="postOrder">Post</button>
<p v-if="notMyTurn">You can trade on your turn.</p>
```

`notMyTurn` is false in a phase that is not turn-based, so the same screen
works with and without turns. `useTurn()` also gives `isMyTurn`,
`currentPlayer`, `timeLeftText` and `endTurn()`. To react to a refusal on
the screen itself (e.g. keep a form filled), watch `lastRefusal` or use
`subscribeToModuleMessages()`, also from `@ibex-tudelft/ibex-std/client`.
The turn messages and the refusals carry no `meta.component`, so they never
reach a `*.handlers.ts` handler: do not handle them there.
