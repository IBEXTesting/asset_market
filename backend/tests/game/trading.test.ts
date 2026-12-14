/**
 * The decision phase "trading" on its own (`npm test`: no timers, no network).
 *
 * Each recorded round starts directly at this phase, from the state the
 * earlier phases handed over (fixtures/automata.boundaries.json), plays only
 * its recorded messages and stops: it must hand on exactly what the full game
 * handed on. Then the contract (docs/dev/phases.md, "trading"): who decides,
 * one decision each within its limit, refusals with a reason, each player
 * shown only their own limit and decision, and a decider who does not decide
 * handed on as null.
 */
import { boundaryOf, componentState, normalize, phase, replay, replayPhase, script } from "@ibex-tudelft/ibex-core/testing";
import type { PhaseRunResult } from "@ibex-tudelft/ibex-core/testing";
import { DECISION, PHASES, PLAYERS, ROUNDS, bench, boundaries, decide, fitting, misfits, oneRound, recorded, record } from "./kit";
import type { Limit } from "./kit";

const PHASE = "trading";
type Decisions = { deciders: number[]; decided: number[]; limits: Record<string, Limit>; context: Record<string, unknown>; decisions: Record<string, { value: unknown }> };

const runs = new Map<number, PhaseRunResult>();
beforeAll(async () => {
  for (const round of ROUNDS) runs.set(round, await replayPhase(bench(), { record, round, phase: PHASE, state: boundaryOf(boundaries, PHASE, round).before }));
});

describe.each(ROUNDS)("round %i, as recorded", (round) => {
  test("hands on what the full game did", () => {
    expect(normalize(runs.get(round)!.stateAfter)).toEqual(normalize(boundaryOf(boundaries, PHASE, round).after));
  });

  test("every decider's decision is confirmed to them and handed on; the phase ends when all have decided", () => {
    const run = runs.get(round)!;
    const { deciders } = componentState<Decisions>(run.observation.atEnd(PHASE, PLAYERS[0]!, round), DECISION);
    const handed = ((run.stateAfter.properties.computed as { decisions?: Record<string, Record<string, unknown>> }).decisions ?? {})[PHASE] ?? {};
    expect(Object.keys(handed).map(Number).sort((a, b) => a - b)).toEqual(deciders);
    const confirmed = run.observation.inPhase(PHASE, round).filter((d) => d.type === "decision-confirmed");
    expect(confirmed.map((d) => d.recipients[0]).sort((a, b) => a! - b!)).toEqual(deciders);
    for (const d of confirmed) expect(handed[d.recipients[0]!]).toEqual((d.payload as { value: unknown }).value);
    expect(run.observation.endedAt(PHASE, round)).toBeDefined();
  });

  test("each player is shown only their own limit, context and decision", () => {
    const run = runs.get(round)!;
    for (const player of PLAYERS) {
      const state = componentState<Decisions>(run.observation.atEnd(PHASE, player, round), DECISION);
      for (const map of [state.limits, state.context, state.decisions]) expect(Object.keys(map).filter((k) => k !== String(player))).toEqual([]);
      const handed = (run.observation.atEnd(PHASE, player, round) as { properties: { computed: { decisions?: Record<string, Record<string, unknown>> } } }).properties.computed.decisions ?? {};
      for (const byPlayer of Object.values(handed)) expect(Object.keys(byPlayer ?? {}).filter((k) => k !== String(player))).toEqual([]);
    }
  });
});

describe("hand-written cases", () => {
  const at = PHASES.indexOf(PHASE);
  const before = PHASES.slice(0, at).map((p) => phase(p, ...recorded(record, 1, p)));
  const after = PHASES.slice(at + 1).map((p) => phase(p));
  const decidersAndLimits = () => {
    const run = runs.get(1)!;
    const all = componentState<Decisions>(run.observation.atEnd(PHASE, PLAYERS[0]!, 1), DECISION).deciders;
    const limits = Object.fromEntries(all.map((p) => [p, componentState<Decisions>(run.observation.atEnd(PHASE, p, 1), DECISION).limits[p]!]));
    return { all, limits };
  };
  const play = (...events: ReturnType<typeof decide>[]) => replay(bench(), script(oneRound).round(...before, phase(PHASE, ...events), ...after).build());
  const reasons = (observation: Awaited<ReturnType<typeof play>>["observation"]) =>
    observation.inPhase(PHASE).filter((d) => d.type === "decision-refused").map((d) => (d.payload as { reason: string }).reason);

  test("a second decision by the same player is refused (already decided), or comes after the phase ended when they were the last to decide", async () => {
    const { all, limits } = decidersAndLimits();
    if (!all.length) return;
    const d = all[0]!;
    // The player's recorded decision when there is one (the rules took it), else any value within the limit.
    const sent = record.rounds.find((r) => r.round === 1)?.phases.find((p) => p.phase === PHASE)?.events.find((e) => e.playerNumber === d && e.eventKey.endsWith("@decide"));
    const good = sent ? (sent.raw as { payload: { value: unknown } }).payload.value : fitting(limits[d]!);
    const { observation } = await play(decide(d, good), decide(d, good));
    expect(observation.inPhase(PHASE).filter((x) => x.type === "decision-confirmed")).toHaveLength(1);
    expect(reasons(observation)).toEqual(all.length > 1 ? ["already decided"] : []);
  });

  test("a decision outside the limit is refused with its reason, and changes nothing", async () => {
    const { all, limits } = decidersAndLimits();
    if (!all.length) return;
    const d = all[0]!;
    const bad = misfits(limits[d]!);
    const { observation } = await play(...bad.map(([v]) => decide(d, v)));
    expect(reasons(observation)).toEqual(bad.map(([, r]) => r));
    expect(observation.inPhase(PHASE).filter((x) => x.type === "decision-confirmed")).toEqual([]);
  });

  test("a player who does not decide in this phase is refused: not yours to decide", async () => {
    const { all } = decidersAndLimits();
    const outsider = PLAYERS.find((p) => !all.includes(p));
    if (outsider === undefined) return;
    const { observation } = await play(decide(outsider, 0));
    expect(reasons(observation)).toEqual(["not yours to decide"]);
  });

  test("nobody decides: the phase ends on its timer and hands on null for every decider", async () => {
    const { all } = decidersAndLimits();
    const { observation } = await play();
    expect(observation.endedAt(PHASE)).toBeDefined();
    const handed = ((observation.stateAfter(PHASE, 1).properties.computed as { decisions?: Record<string, Record<string, unknown>> }).decisions ?? {})[PHASE] ?? {};
    expect(Object.fromEntries(all.map((p) => [p, null]))).toEqual(handed);
  });
});
