---
name: ibex-finish-game
description: Finish an ibex game once its phases are done - the two example instances (Run and Play), how-to-run instructions in the plan, the data exporter, once-per-game reports, game.yaml's recommended setup, and a passing certify. Use when every phase in docs/dev/phases.md is marked done, or before handing the game over or sharing its repository.
---

# Finish the game (Part C)

- **Both example instances**, in `shared/examples/`, both listed
  in the game manifest's `examples[]` (`{ "id", "label", "description",
  "file" }`) so they appear on the game's page on the server (the starter game
  has both: update them to the real game):
  - `automata.json`, automata in every seat, the tests' game
    (`ibex-test-game`, step 2); its button is **Run** (automated players
    only, optionally stopping after a phase);
  - one with **exactly one human seat** plus automata (`play.json`);
    its button is **Play**. One person must be able to try it: a second human
    seat means a Play that waits forever in the first phase.
- **How to run**: fill in the plan's last section in a few lines: start the
  server (`npx ibex dev`), log in, open the game (☰ → Games → Open), press
  Play (you take the human seat) or Run (automata only; choose "Stop after"
  to stop at a phase, then download the data and each player's view); without
  a browser, `npx ibex run shared/examples/automata.json
  [--stop-after <phase>]`; stop the server with `npx ibex stop`. Point to
  `IBEX_DOCS/getting-started.md` for the login and the first start rather
  than repeating them.
- **Data export**: the exporter for the columns agreed in the plan,
  registered next to the game in `backend/src/index.ts`
  (`games.registerExporter(exporter)`). ibex adds its own files to every
  export when the server records: the record and the **behavioral log**
  (every action, with an agent's reasoning, and every message the server
  sent, with who received it and the game time), so the exporter does not
  need to log actions or reasoning: it gives the game's own tables. Never
  name a file `<id>.log.csv` or `<id>.record.json` (the export fails); see
  `IBEX_DOCS/recorder-and-replay.md` § "The behavioral log". Keep every
  time column in **game time**: what the game stamps (orders, trades, a
  result's `timestamp`) is game time, but a phase record's `startedAt` /
  `endedAt` in the exporter's input are wall-clock times; a phase's start
  or end the tables need is recorded by the game in game time (a
  `phaseBeginning` hook writing `gameState.gametime` to `computed`), see
  `IBEX_DOCS/guide-services.md` § GameService, `registerExporter`.
- **Once-per-game reports** (final payment) from a `gameEnd` hook.
- **The game's identity and setup**: check `game.yaml` with the researcher:
  its `id` (`ultimatum`, the folder's name), its display `name`, and `setup.ibex.certified`, the ibex versions the game is
  certified on (its tests passed on them; the developer adds one after certifying on it, and it is trusted as written). The game never names its organization: where it sits gives
  it (`local` until the workspace is connected to an organization), so the
  game moves to another organization unchanged. Renaming the game changes
  its `id`, its folder and `package.json`'s `name`, nothing else (no file or
  class carries the game's name); records made before keep the old full
  name.
- **Final gate**: <!-- ibex-checks --> `node ../../../tools/ibex-checks/src/cli.mjs gate . --final`; the researcher signs
  off `docs/dev/checks/final.md`. Tell the researcher what is flagged before
  certify, release or publish.
- **Certify**: `npm run certify` must pass (the build, then every replay
  test): it certifies the game on the workspace's ibex. A game developed here
  is served from its source without it; a release requires it.
- **Commit**, and tell the researcher the game is ready to share: published
  (`npx ibex publish`), others can develop it; **released** (`npx ibex release
  <x.y.z>`: certified on the workspace's ibex, which it records in
  `game.yaml`, then published with its built dist), researchers install it to
  serve it without its code (`IBEX_DOCS/releases.md`). A release is never
  changed: a fix is a new release.
