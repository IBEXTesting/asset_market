/**
 * The results phase on its own (`npm test`: no timers, no network).
 *
 * Each recorded round starts directly at the results, from the state the
 * decision phases handed over, plays only this phase and stops. It must hand
 * on exactly what the full game handed on. Then the contract
 * (docs/dev/phases.md, "results"): the round is settled by the game's rule,
 * each payoff is added to the balance, each player is shown what the rule
 * shows them, and the phase ends when everyone is ready (or on its timer).
 */
import { boundaryOf, componentState, normalize, phase, replay, replayPhase, script } from "@ibex-tudelft/ibex-core/testing";
import type { PhaseRunResult } from "@ibex-tudelft/ibex-core/testing";
import { seenBy } from "../../src/kit/seen";
import type { Settled } from "../../src/kit/types";
import { PHASES, PLAYERS, RESULTS, ROUNDS, bench, boundaries, oneRound, ready, recorded, record } from "./kit";

const runs = new Map<number, PhaseRunResult>();
beforeAll(async () => {
  for (const round of ROUNDS) runs.set(round, await replayPhase(bench(), { record, round, phase: "results", state: boundaryOf(boundaries, "results", round).before }));
});
const settledOf = (run: PhaseRunResult) => ((run.stateAfter.results ?? []) as { round: number; settled: Settled }[]).at(-1)!;
const balanceBefore = (round: number, p: number) =>
  (((boundaryOf(boundaries, "results", round).before.properties.computed as { own?: Record<string, { balance: number }> }).own ?? {})[p]?.balance ?? 0);

describe.each(ROUNDS)("round %i, as recorded", (round) => {
  test("hands on what the full game did, and keeps the round in results", () => {
    const run = runs.get(round)!;
    expect(normalize(run.stateAfter)).toEqual(normalize(boundaryOf(boundaries, "results", round).after));
    expect(settledOf(run).round).toBe(round);
  });

  test("each payoff is added to the player's balance", () => {
    const { settled } = settledOf(runs.get(round)!);
    for (const p of PLAYERS) expect(settled.players[p]!.balance).toBe(balanceBefore(round, p) + settled.players[p]!.payoff);
  });

  test("each player is shown what the game's rule shows them, and nothing more", () => {
    const run = runs.get(round)!;
    const { settled } = settledOf(run);
    for (const p of PLAYERS) {
      const view = run.observation.atEnd("results", p, round);
      expect(componentState<{ settled: Settled }>(view, RESULTS).settled).toEqual(seenBy(settled, p));
      const shown = ((view as { results?: { settled: Settled }[] }).results ?? []).at(-1)!.settled;
      expect(shown).toEqual(seenBy(settled, p));
    }
  });

  test("ends when every player is ready", () => {
    expect(runs.get(round)!.observation.endedAt("results", round)).toBeDefined();
  });
});

describe("hand-written cases", () => {
  const before = PHASES.filter((p) => p !== "results").map((p) => phase(p, ...recorded(record, 1, p)));

  test("a player who is not ready: the results end on their timer, settled the same", async () => {
    const all = await replay(bench(), script(oneRound).round(...before, phase("results", ...PLAYERS.map(ready))).build());
    const late = await replay(bench(), script(oneRound).round(...before, phase("results", ...PLAYERS.slice(1).map(ready))).build());
    expect(late.observation.endedAt("results")).toBeDefined();
    expect(normalize(late.observation.stateAfter("results", 1).results)).toEqual(normalize(all.observation.stateAfter("results", 1).results));
  });
});
