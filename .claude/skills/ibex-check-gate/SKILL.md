---
name: ibex-check-gate
description: Run the ibex-checks gate after each phase of an ibex game is built, and the final gate once the last phase is built; show the researcher the report and get their sign-off. Use at the end of every phase (after ibex-build-phase step 8, before marking it done) and before certifying, releasing or publishing.
---

# The check gate

Every phase ends with the gate, and the game ends with the final gate. The
gate runs every check, writes a report the researcher reads, and keeps their
sign-off. A failed check is **flagged, never a stop**: the work goes on, but a
flag is fixed or, when the researcher accepts it, the reason is written next
to it in the report.

## After each phase

Before a phase is built, its contract is proposed to the researcher
(`ibex-build-phase`, step 1). **Every time you propose a contract** (a phase's
contract, the plan, or a change to either), put its clickable link (the absolute
`file:///` URL of `docs/dev/phases.md`, or of `docs/dev/plan.md`) in the same
message, above the contract.

1. Finish the phase's steps (contract, schemas, server code, automata, tests,
   screen, try by hand) and re-record the test game if the phase changed it.
2. Run, from the game's folder:

   ```bash
   node ../../../tools/ibex-checks/src/cli.mjs gate . <phase>
   ```

   It writes `docs/dev/checks/<phase>.md`.
3. Fix every flag you can. For each, say in plain words what it caught. Run
   the gate again until only flags the researcher must decide on are left.
4. Give the researcher **one link: the report** (the `file:///` link the gate
   prints). It is the one document they need to sign off: the checks, the
   phase's whole contract, the payoff card (when the phase settles payoffs)
   and one round that stands for the phase: its inputs, the rule, then its
   outputs with their values, including what each player saw. Other rounds
   are checked automatically and shown only when they differ in kind. Ask them
   to read it and fill in the last line of the file ("Checked by", name and
   date). Never sign off for them. A check that "waits on" a later phase is
   expected: tell them which phase resolves it.
5. Mark the phase done in `docs/dev/phases.md` and commit, the report included.

## What the gate checks, and what to do when it flags

| Group | Flag | Do |
|---|---|---|
| 1 Paperwork | plan not approved, contract fields empty, an earlier phase not signed off or out of date | finish the paperwork; ask the researcher to read and sign the earlier report |
| 2 Schemas | `ibex validate` fails; manifest and examples disagree | fix the schema or example |
| 3 Build | type errors | fix them |
| 4 Determinism | `Math.random`, the clock, global timers, `fetch`, files, env, module variables in `backend/src`; two replays differ | remove it (CLAUDE.md, "Deterministic mechanics"). Only what never reaches the game (a log line's time) may stay, with `// ibex-checks: allow <reason>` on the line |
| 5 Phase alone | `<phase>.test.ts` missing or failing | write or fix it; never change a rule to pass |
| 6 Edge cases | no `script(...)` cases | add the cases live games rarely reach |
| 7 Who sees what | the contract hides something and no `checkNoninterference` test covers the phase | add one per hidden value: change it, show other players' views stay the same until it may be seen |
| 8 Regression | the replay differs from the committed outcome, or a test fails | an unintended change is a bug: fix the code. An intended one: record again, explain the difference to the researcher, they sign off the new report |
| 9 Payoffs | `checks/oracle.mjs` missing, or a round differs from it | write the plan's payoff rule out again in `checks/oracle.mjs`, from the plan, never from the game's code; a difference is a bug in one of the two: find which with the researcher |

## The payoff oracle

`checks/oracle.mjs` exports a function that gets `{ config, rounds }` (each
round: `round`, `before(phase)`, `after(phase)`, the state handed to and by a
phase, and `results`, what the game settled) and returns one card per round:
`{ phase, round, question, inputs, expected, actual }`. `expected` comes from
the rule written out again; `actual` from `results`. Start from the template
the setup wrote, and write it when the phase that settles payoffs is built.

## Once the last phase is built

```bash
node ../../../tools/ibex-checks/src/cli.mjs gate . --final
```

It adds: every phase signed off and still current, a Run and a Play example,
the live test, saves and isolation tests, an exporter. The researcher signs
off `docs/dev/checks/final.md` (give them its clickable link). Before `npm run certify`, `npx ibex release`
or `npx ibex publish`, tell the researcher whether the final gate is green and
signed off; if not, say what is flagged.
