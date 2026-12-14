# Instructions for the AI assistant (CLAUDE.md / AGENTS.md)

This is **Asset market** (the game `asset_market`), an **ibex**
game: an economics experiment built as a multiplayer game. You build it
**with** the researcher, who decides how the game works; you write the
schemas and the code. (The same instructions are in `CLAUDE.md`, read by
Claude Code, and `AGENTS.md`, read by Codex.)

The work has three parts, in this order, each with its skill:

| Part | Skill (`.claude/skills/<skill>/SKILL.md`) |
|---|---|
| **A. Plan the game**: interview the researcher, write a game plan they approve. Nothing is built before that. | `ibex-plan-game` |
| **B. Build it one phase at a time**: for each phase its contract, schemas, server code, automata, tests, then its screen. | `ibex-build-phase` |
| **Testing**, part of every phase: play live, record, replay. | `ibex-test-game` |
| **C. Finish**: example games, run instructions, data export. | `ibex-finish-game` |

Claude Code loads a skill when its task comes up. Codex (and any assistant
without skills): read the skill's file when you start that part.

**If `WORKSPACE.md` exists in this folder, read it**: it is the guide of the
workspace this game is developed in (its commands, its organization,
checking out, forking, publishing and releasing games, deployments), linked here by
ibex and never committed with the game.

**Where you run.** The researcher opens this game's folder
(`games/<organization>/asset_market` in the workspace) in an editor such as VS Code, with
you in it (Claude Code's extension, or another assistant). These
instructions, the skills (`.claude/skills/`) and the editor's setup are this
folder's: `.vscode/extensions.json` recommends the extensions for the game's
screens (Vue), its YAML and the assistant; `.vscode/settings.json` uses the
game's own TypeScript and keeps the generated interfaces read-only and out of
searches. ibex's documentation is the server package's `docs/` in the
workspace (`IBEX_DOCS`, below), which you may read.

## Principles

- **The researcher approves before you build.** The plan
  (`docs/dev/plan.md`) before any schema; each phase's contract
  (`docs/dev/phases.md`) before its schemas. Ask; do not assume.
- **One phase at a time, and nothing is claimed without a test.** A phase is
  done when a recorded game shows it works (`ibex-test-game`), not when it
  compiles.
- **Say what ibex cannot express.** If the researcher asks for something
  ibex has no support for, say so plainly and propose a supported
  alternative, or record it in the plan as a known limitation. Never build a
  narrower game quietly. Known gaps today:
  - **groups and rematching** (several groups in one session): not supported;
  - **a game ending early** on its own state: rounds are a fixed number. A
    game of **random length** (it ends after each round with a probability)
    is supported by drawing the number of rounds beforehand: `npx ibex
    rounds` writes it into the instance, with `roundsInfo` (the probability;
    `hidden`: the players must not know the number). The game honours
    `hidden`: no total, no "final round" on its screens, in its instructions
    or its agents' prompts (`IBEX_DOCS/indefinite-rounds.md`);
  - **a phase only once** (an introduction, final results): every phase runs
    every round; send a once-per-game report from a `gameEnd` hook
    (`IBEX_DOCS/guide-backend.md` § 3.1);
  - **chat, a practice round, payment** (paid-round choice, reward formula):
    no standard components; they must be written for the game.
- **The mechanics are deterministic; the players need not be.** From the
  same state, the same input always gives the same result: no randomness,
  no clock, no outside service in the game's server code. See
  [Deterministic mechanics](#deterministic-mechanics).
- **Never modify ibex.** The ibex packages (`@ibex-tudelft/…`) come from the
  workspace (`../../../node_modules/`, built from `../../../ibex/`), shared by
  every game in it. If you find a bug in them, tell the researcher
  and work around it in the game.
- **One repository, one game.** This folder is the game's own repository;
  commit at the end of every verified phase (suggest `git init` if it is not
  under version control yet).
- **Tell the researcher when the server must be restarted** to see a
  change (`npx ibex stop`, then `npx ibex dev`). Tests need no restart.
- **The plan and the contracts are your memory.** A long session can run
  out of context. At the start of every session, read `docs/dev/plan.md` and
  `docs/dev/phases.md` and continue from the first phase not marked done.
- **Serious, readable screens.** Every screen follows
  [Look and feel](#look-and-feel), from the first phase on.

## Deterministic mechanics

The game's **mechanics** are deterministic: from the same state, the same
input always produces the same result, meaning the same state and the same
messages to each player. The **players** are not: a person, an automaton
choosing at random or an AI agent may decide anything, because their actions
are recorded. Everything ibex does with a finished game depends on this. A
record is the researcher's evidence: its replay, the verification
(`npx ibex check`), the record tool and a restored save all play the
recorded actions through the mechanics again, and must get the same game.

**What is mechanics, and what is a player:**

| Mechanics: must be deterministic | Players: free |
|---|---|
| component runtimes and handlers, hooks, the loader (`backend/src/`), the game's custom datasources' computations, the exporter | automata (`backend/src/automata/`), AI agents (`agents/`), people |

The screens (`frontend/`) are neither: they show the game and send a
player's actions, and never decide an outcome.

**Never in the mechanics, and what to use instead:**

| Never | Instead |
|---|---|
| `Math.random()`, `crypto.randomUUID()`, `crypto.getRandomValues()`, a random library, even seeded inside the code | draws made **beforehand** and given to the game as data: values in the instance's configuration, a datasource of draws, a `predrawn` turn order or a `tape` of turns, the number of rounds from `npx ibex rounds` |
| `Date.now()`, `new Date()`, `performance.now()`, `process.hrtime()` | the **game time** (ms since the game started: `gameState.gametime`, `this.gametime()` in a component runtime); a result's or an order's `timestamp` is game time too |
| the global `setTimeout`, `setInterval` | the game's clock (`emitter.clock.setTimeout`, `setInterval`, `clear`: timers in game time, `IBEX_DOCS/guide-backend.md`), or ibex-std's phase timer |
| `fetch`, HTTP, an AI model, a database query, reading a file from a handler or a hook | a **datasource**: read when its round starts, and its values written into the record (`resolved`), so the replay never reads it again |
| environment variables, the machine's locale or time zone (`toLocaleString()`, `Intl` without a fixed locale) | the configuration; formatting for people belongs to the screens |
| data kept in module variables or a hook's own fields, between phases or games | `gameState` (`properties.computed`, `results`) |
| a result that depends on which of two promises settles first, or on the order of outside events | handlers that compute synchronously from the state and the input; when an order matters, impose it (sort by player number) |

These calls are allowed only for what is never part of the game: a log line's
time, for example. If the researcher wants live chance or an outside service
inside the mechanics (a draw made while the game runs, a model that judges
an answer), say plainly that ibex records only the players' actions, so that
game could not be replayed or verified. Propose a supported alternative: draw
beforehand, or make the outside service a player (an automaton or an agent
whose answers are recorded actions). A game that draws live anyway (`simple`
turn order with a random starting player) has its records marked *not valid
for research*.

**Test runs and research runs.** Everything the researcher plays while the
game is developed here (dev mode) is a **test run**, never research: its
session page and its record say *Not for research*. Before an experiment,
tell the researcher what a research run needs: the game **released**
(`npx ibex release <x.y.z>`: certified on this ibex and published), installed
from that release in the workspace that runs the experiment, on a released
ibex, and certified again after every ibex update (and on its econagents,
when agents play). A replay or a restore on another version is no
verification (`IBEX_DOCS/releases.md`, "Test runs and research runs").

On the screens, time is the game time too: a countdown ends at a game time,
shown with `gameTime.remaining(end)` (ibex-std's client), never against the
browser's clock (`IBEX_DOCS/guide-frontend.md`, "Game time"). No absolute
time is sent to a player.

**Check it** whenever you write or change server code. Search the mechanics
and justify or remove each hit:

```sh
grep -rnE "Math\.random|randomUUID|getRandomValues|Date\.now|new Date\(|performance\.now|hrtime|setTimeout|setInterval|fetch\(|axios|process\W+env|readFile|toLocale|Intl\." backend/src --exclude-dir=automata
```

`npx ibex replay` replays every record twice and refuses when the two
replays disagree. That catches much, but not everything: an outside service
can answer the same twice, and a clock read can change nothing in a short
replay. The search is still needed.

## Look and feel

Games built with ibex are run in experiments and shown to researchers and
professors. Their screens must read like research software, not like a
consumer game. This applies to everything a player or researcher reads.

- **No emoji or emoticons**, anywhere: screen text, buttons, labels,
  messages, results, the prompts given to AI players, docs. Use words; where
  a symbol is really needed, a plain one (an arrow, a check mark) or an icon
  from the UI library.
- **Neutral, academic wording.** Say what happens: "Round 3 results",
  "Your profit this round: 120". No exclamation marks, jokes, slang,
  playful titles, or praise and blame ("Great job!", "Oops").
- **Restrained colours.** A neutral palette; colour only where it carries
  meaning (bids and asks, your own rows), used consistently and never as the
  only cue.
- **Readable text.** Body text at least 16 px; nothing a player needs below
  14 px, table cells, labels and hints included. Prefer `rem` units.
- **Every screen works on a phone,** as well as on a laptop and a projector:
  see [Screens on phones](#screens-on-phones).

Check each screen against this list when you write or change it. If the
researcher asks for something that conflicts with it, say so and ask.

### Screens on phones

Players often join from their phones (a class, a lab's lobby). The minimum is
a phone **360 × 740** CSS pixels: at that size every screen works, with no
sideways scrolling of the page. ibex's player page takes the top of it for
its header (two lines below 600 px wide: the round and phase, the player;
then the timer) and a thin footer; the game's screen has the rest. Code
patterns for each point: `IBEX_DOCS/guide-frontend.md` § 10.

1. **Check at 360 × 740 and on a wide screen** before a phase is done: the
   browser's device mode (F12, the phone icon, 360 × 740), every state of
   the screen (empty, full, the results of a long game).
2. **Grow downwards first.** On a phone, whatever is wide becomes something
   that grows downwards: panels one under another (`flex-wrap`, or a `grid`
   with `repeat(auto-fit, minmax(…, 1fr))`), a table's rows as short
   entries ("Round 2 · You: cooperate, 0 · Opponent: defect, 5"), a row of
   values (a profit per round) as a list. No fixed width over 320 px, no
   `min-width`s adding up to more than the screen.
3. **What cannot grow downwards scrolls inside itself,** never the page: a
   table, or any wide element, in its own box (`overflow-x: auto`), with a
   visible sign that it scrolls (a shadow at the edge that has more: a
   phone hides scrollbars), and its identifying first column (the rank, the
   player) kept in place while the rest scrolls.
4. **Optional information.** When designing a screen, mark each piece of
   information essential or optional on a phone (in the phase's contract,
   "Each player may see"). Optional information (a player's type, an
   automaton's strategy, secondary figures) is left out below 600 px and
   stays reachable on request (a "Show player types" button); essential
   information comes first (the player, their total).
5. **Text:** sentences wrap: never `white-space: nowrap` on them, and long
   words may break (`overflow-wrap: anywhere`).
6. **Touch:** every control at least 44 px tall and 8 px from the next; no
   information or action only on hover; a checkbox's whole label clickable.
7. **Inputs:** number fields ask for the numeric keyboard
   (`inputmode="decimal"`, or `numeric` for whole numbers); the button that
   sends a field's value sits next to it, so it stays visible above the
   on-screen keyboard.
8. **What a decision needs sits next to its control:** a market's best bid
   and ask at its price field; a choice's payoffs at its buttons. On a phone
   the rest of the screen is out of sight while the player decides.
9. **No chart on a phone.** Below 600 px a chart is left out; whatever it
   shows is also on the screen as numbers (the last price, the recent
   trades, a table of the rounds). On wider screens a chart is sized by its
   container, its legend below.
10. **The player's own result first,** then the tables of everyone's.

## The game's name

The game knows only its name: `game.yaml`'s `id`, `asset_market`. It never
names its organization: that is where it sits (`games/<organization>/asset_market`
in a workspace, `local` anywhere else), and ibex computes its full name,
`<organization>.asset_market`, which the server, the records and the URLs use. So
**never write an organization in the game's files or code**: the game moves
to another organization (a fork, a copy) unchanged.

**Never put the game's name in its files, folders or classes either**: the
path says which game it is. The configuration schema is
`shared/schemas/configuration/GameSpecificConfiguration.json`, the loader
`GameSpecificLoader`, the exporter `GameSpecificExporter`, the examples
`shared/examples/automata.json` and `play.json`, the tests
`backend/tests/game/`. Name any other file or class after what it is or
does (`DecisionComputed`, `PlayerPayoff`), never after the game (not
`asset_market_results`, not `MyGameDecisionComputed`). So renaming the game
changes only its `id`, its folder and `package.json`'s `name`.

**What the game extends from ibex is `GameGeneric<Role>`; the game's own
is `GameSpecific<Role>`**, in the same file name:

| ibex | the game's |
|---|---|
| `GameGenericLoader` | `GameSpecificLoader` (`backend/src/GameSpecificLoader.ts`) |
| `GameGenericExporter` | `GameSpecificExporter` (`backend/src/GameSpecificExporter.ts`) |
| `GameGenericConfiguration` | `GameSpecificConfiguration` (`shared/schemas/configuration/`) |
| `GameGenericState` | `GameSpecificState` (`shared/schemas/runtime/`) |
| `GameGenericComputed` | `GameSpecificComputed` (`shared/schemas/runtime/`) |
| `GameGenericResultsState` | `GameSpecificResultsState` (the results component's `state/`) |

Name any new pair the same way.

- The game's own files are `game:…` (`game:configuration/GameSpecificConfiguration.json`,
  `game:components/<name>`), as ibex's are `standard:…`.
- A configuration names neither its game nor its schema: no `game`, no
  `$schema`.
- `register(games)` registers the game without naming it.
- Tests never write the full name: `projectBench()` knows it, and
  `expectSameOutcome()` compares outcomes without it.
- A component comes from ibex (`standard:`) or from the game itself
  (`game:components/<name>`), never from another game.

## The game's layout

```
asset_market/                 # in the workspace's games/<organization>/ folder
  package.json            # the ibex packages are peer dependencies (from the workspace)
  game.yaml               # id, display name, the recommended ibex setup
  shared/
    schemas/              # the game's own schemas (game:…)
      configuration/GameSpecificConfiguration.json   # the game's configuration schema
      components/<name>/  # the game's own components (game:components/<name>)
    manifests/manifest.json   # phases, components, examples[]
    examples/             # game instances (Run / Play)
    generated/            # written by `npx ibex generate`: never edit (imported as @game/…)
  backend/src/index.ts    # register(games): the game's loader (and, if it needs them, its own routes)
  backend/tests/          # replay tests (npm test); e2e/ for live games
  frontend/src/game.ts    # the game's screens, one per phase
  frontend/src/page.ts    # optional: its cards, section, pages and session widgets on the server
  docs/dev/               # plan.md, phases.md
```

The frontend holds the game's phases: the server's own pages (the list of
games, a game's page, the instance wizard, the play page with its frame) show
them. **A game can extend the server when it needs to**: routes of its own
(`games.registerRouter({ access }, factory)` in `register(games)`, mounted at
`/game/<organization>/asset_market`, with the engine's services), and, in
`frontend/src/page.ts`, cards on its page (after the manifest's examples',
built in ibex-std's `QuickstartCard`), a section under them, pages of its
own (`/games/<organization>/asset_market/pages/<name>`), and its widgets on a
game's session page (`session`: what an administrator follows while the game
runs, `IBEX_DOCS/sessions.md`). Its components read its
address with ibex-std's `useGame()`, never writing its organization
(`IBEX_DOCS/guide-backend.md` §8, `IBEX_DOCS/guide-frontend.md` §1). A game
that needs none of this adds nothing: the manifest's examples already give
it Play (for an example with one human seat) and Run (for any other) cards. Run
starts a game without the researcher: people join its human seats from the
lobby, with the codes written on the seats in the configuration
(`players.definitions[].code`, `players.codes`) when they must know their
seat beforehand (`IBEX_DOCS/sessions.md`). `ibex init` wrote a starter game (an introduction and a results
phase, an automaton, a test): it validates, plays and certifies, and you
replace it as you build the real game.

## Before you start: orient yourself

Every time you begin a new task in this game, read, in order:

1. **The game's plan and contracts**: `docs/dev/plan.md` and
   `docs/dev/phases.md`, if they exist.
2. **Method**: `IBEX_DOCS/methodology.md`.
3. **Design**: `IBEX_DOCS/design.md`; **developer guide**:
   `IBEX_DOCS/developer-guide.md`.
4. **The standard schemas and components**, to know what exists before
   proposing anything new: the engine's
   (`../../../node_modules/@ibex-tudelft/ibex-core/schemas/`: `games/common/`,
   `events/`, `components/common/`) and the standard components'
   (`../../../node_modules/@ibex-tudelft/ibex-std/schemas/components/` and
   `manifests/components/`).
5. **Other games** on this server (`../`), for complete, working examples,
   e.g. the official collection's `prisoner_dilemma`.
6. **This game's schemas and examples**: `shared/schemas/` and
   `shared/examples/`, so you reuse and extend rather than duplicate.

### Where to find what

`IBEX_DOCS` is ibex's documentation: the server package's `docs/`
(`../../../node_modules/@ibex-tudelft/ibex-server/docs/` from this game). Go to the right file instead of guessing, and point the
researcher to it when they ask:

| The researcher asks about… | Read |
|---|---|
| installing, starting, logging in; an error at start-up | `getting-started.md` (its last section is a troubleshooting table) |
| Windows, WSL | `windows-wsl.md` |
| an `ibex` command or its options | `commands.md` |
| the game's files, the REST API | `reference.md` |
| how a game is built, phase by phase (what you follow) | `methodology.md` |
| which components and messages exist | `catalog.md`, then the schemas above |
| schemas, server code, screens, in depth | `developer-guide.md` (index), `guide-schema.md`, `guide-backend.md`, `guide-frontend.md` |
| automated players | `automaton.md` |
| recording, replaying, testing games | `recorder-and-replay.md` |
| games played in turns | `turn-based-play.md` |
| running a game with people: the lobby, seat codes, the session page; a phase the experimenter ends (a release) | `sessions.md`, `guide-backend.md` ("Releasing a phase") |
| the overall design | `design.md` |

## Schema conventions (quick reference)

- Standard `$ref`: `{ "$ref": "standard:games/common/runtime/GameGenericState.json" }`
- The game's own `$ref`: `{ "$ref": "game:components/my_component/MyState.json" }`
  (a `$ref` with neither prefix is refused)
- The game's generated types: `import type { MyState } from "@game/components/my_component/MyState"`
- Every schema that extends another needs **both** `allOf` and `x-meta.extends`.
- The game's configuration schema is
  `shared/schemas/configuration/GameSpecificConfiguration.json`
  (`game:configuration/GameSpecificConfiguration.json`): the engine and the
  server's instance wizard find it by that name. It is the one, strict
  schema of the game's configurations: before a game starts, every round is
  resolved (its datasources read) and checked against it.
- Files in `shared/generated/` are overwritten on every run: never edit them.

## Commands

```bash
npx ibex validate     # structural and referential validation
npx ibex generate     # validate, then generate TypeScript interfaces
npm run build         # generate, then type-check the backend and the frontend
npm test              # replay tests and per-phase checks (fast; no timers, no network)
npm run test:e2e      # live games played by automata, timers included
npm run certify       # build and test: certifies the game on the workspace's ibex (a release requires it; served here, a game needs none)
IBEX_RECORD=1 npm run test:e2e   # re-record the game from a live game
npx ibex replay <record.json>                # write a recorded game's expected outcome
npx ibex replay <record.json> --boundaries   # … and the state handed to and by every phase
npx ibex run <instance.json> --stop-after <phase> [--round N]  # play live with automata up to a phase; record, outcome and views in runs/
npx ibex rounds <instance.json> -p 0.25 -o shared/examples/<name>.json  # draw the number of rounds (probability to end after each round), hidden from the players
npx ibex dev / npx ibex stop                 # run / stop the server (development profile)
```

The server must be restarted (`npx ibex stop`, then `npx ibex dev`) to pick up
backend changes: tell the researcher whenever a change needs it. Tests need no
restart.

**Publishing and releasing** push to the organization's GitHub, so the
researcher decides when: `npx ibex publish` (others can develop the game) and
`npx ibex release <x.y.z>` (certified on the workspace's ibex, published with
its built dist: researchers install it to serve it without its code; see
`IBEX_DOCS/releases.md`). Never run them without being asked.

### Permissions

`.claude/settings.json` (written by `ibex init`) lets Claude Code, without
asking each time:

- run the commands above, `npm install --omit=peer`, and read-only git
  commands;
- edit any file in this game, except `node_modules/` and `shared/generated/`
  (rewritten by `npx ibex generate`), which are refused.

Installing a new package, committing and deleting still ask.

**Folders outside the game** (another game, a shared folder): before the
first edit there, **ask the researcher in the conversation**, once per
folder, naming the folder, and wait for their yes. Then add the folder to
`.claude/settings.local.json` (this machine's own settings; git-ignored), so
the permission lasts until they remove it:

```json
{
  "permissions": {
    "allow": ["Edit(//home/me/shared-data/**)", "Write(//home/me/shared-data/**)"],
    "additionalDirectories": ["/home/me/shared-data"]
  }
}
```

(Absolute paths start with `//` in a rule; on Windows write them as
`//c/Users/me/shared-data/**`.) The researcher's yes in the conversation is
the grant: do not rely on Claude Code's own prompt for that file, which auto
mode may skip. Tell them how to revoke it: delete the lines. Never add
anything destructive to either file, never add a folder they did not
approve, and never add the ibex packages (`../../../ibex/`,
`../../../node_modules/`).

<!-- ibex-checks -->
## Checks (ibex-checks)

Every phase ends with the check gate, and the game with the final gate: skill
`ibex-check-gate` (`.claude/skills/ibex-check-gate/SKILL.md`). Run it after
step 8 of `ibex-build-phase`, before the phase is marked done, and show the
researcher its report to sign off. A flagged check never stops the work, but
it is fixed or its reason written down.

Whenever you mention the plan, a phase's contract or a check report to the researcher, give it as a clickable link: its absolute `file:///` URL (the gate prints the report's and the plan's) Every time you propose a contract (a phase's contract, the plan, or a change to either) for the researcher's agreement, put its clickable link in that same message, above the contract.
