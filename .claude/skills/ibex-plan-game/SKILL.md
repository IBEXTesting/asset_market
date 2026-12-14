---
name: ibex-plan-game
description: Plan an ibex game with the researcher before anything is built - interview them stage by stage (overview, roles, phases, explicit decisions, components) and write docs/dev/plan.md for their approval. Use when the game has no approved plan yet, when the researcher describes a new game or wants to change how the game works.
---

# Plan the game (Part A)

The researcher is not expected to write schemas or code. Interview them, one
question at a time, offering concrete options with a recommendation when
there is a choice. Do not move to the next stage until the current one is
resolved. **No schema is written before the plan is approved.**

**A game with only the starter game** (just made by `ibex init`): before the
interview, offer the researcher to try a finished game first, so they see
what theirs will end with, e.g. the official collection's
`prisoner_dilemma` of TU Delft, if the server has it (`games/tudelft/prisoner_dilemma/`
in the workspace; the
server's admin pages list the games it serves and those it can install). On
its page they can **Play** against an automaton, and **Run** a game of
automata only, stopping after a phase to see each player's view. Their own
game gets the same two examples at the end (`ibex-finish-game`); the starter
game already has both.

## Stage 1: game overview

Ask the researcher to describe the game in plain language: what players do,
what decisions they face, what the outcome looks like. If there is a paper,
a set of participant instructions, or an older implementation, ask for it
and read it first. Do not jump to structure yet.

## Stage 2: roles and player population

Identify the roles (e.g. buyer, seller, voter). Ask how many players the
game needs: a fixed number, a range, or a mix of fixed individuals and
variable-size groups (`PlayerDefinition` in `IBEX_DOCS/design.md`). If the
design needs several groups playing in parallel, say now that ibex does not
support it (CLAUDE.md, Principles).

## Stage 3: phases

Break the game into sequential phases. A typical structure, and the one the
starter game has:

1. **Introduction**: players join and declare themselves ready.
2. **Game phase(s)**: the core action, possibly repeated across rounds.
3. **Results**: outcomes are revealed.

Recommend an introduction and a results phase. Every phase runs in every
round; something that must happen once, at the end of the game (e.g. the
final payment), is not a phase but a `gameEnd` hook. Agree on a name and
purpose for each phase, and on what each phase passes to the next.

## Stage 4: decisions to make explicit

Two builds of the same game easily differ on choices nobody wrote down. Ask
about each of these and record the answer:

- **Where values come from**: drawn in advance (a datasource: a file, inline
  data, or a prebuilt datasource referenced by its internal id, e.g.
  `standard:dam/session_1_no_project`; all repeatable) or fixed in the
  configuration. Never drawn during play.
- **Practice round**: is there one, and is it paid?
- **Payment**: which round is paid (fixed or random among the eligible
  ones), the reward formula, show-up fee.
- **Defaults**: what happens when a player does not act (no submission,
  abstention), and when a phase ends (all acted, a timer, both).
- **Who sees what, and when**: one sentence per phase, the information rule.
  This is what the tests will check most carefully.
- **Data to export**: the CSV tables and columns (a header-only CSV from the
  researcher is ideal).
- **Who plays**: humans, automata (which simple strategies, for tests), LLM
  agents.

## Stage 5: components per phase

For each phase, decide which standard components cover it (`ready`,
`wallet`, `phase_timeout`, `coordination`, `declaration`, `dam`,
`multi_token_dam`, `speculation`: their schemas and manifests are in
`../../../node_modules/@ibex-tudelft/ibex-std/`, described in
`IBEX_DOCS/catalog.md`) and which custom components are needed. `join` and
`phase_transition` are engine modules, never declared in a phase. Tell the
researcher which parts are standard and which are new.

## Stage 6: the game plan, written and approved

Write `docs/dev/plan.md` from everything above:

```markdown
# <Game>: game plan

Status: draft | approved by <researcher> on <date>

## The game in one paragraph
## Roles and players
## Rounds and phases
| Phase | Purpose | Ends when | Components (standard / custom) |
## What each phase passes to the next
## Who sees what, and when
## Decisions
(values, practice round, payment, defaults, timeouts)
## Data to export
## Who plays; what the test games will show
## What ibex cannot express here, and what we do instead
## How to run
(filled in at the end)
```

Give the researcher a clickable link to it, its absolute `file:///` URL <!-- ibex-checks -->,
and ask them to read it and approve it, or correct it. Write the
approval (name, date) into the plan. If something changes later, update the
plan first. Also update `game.yaml`'s display name if the game's name has
changed, and the description in the game's manifest.

Then build it: `ibex-build-phase`.
