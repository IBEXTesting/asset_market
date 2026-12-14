/**
 * The introduction phase on its own (`npm test`: no timers, no network).
 *
 * The game starts directly at the introduction, from the state the recorded
 * game had there (fixtures/automata.boundaries.json), plays only this phase's
 * recorded messages and stops. It must hand on exactly the state the full
 * game handed on. Then the contract (docs/dev/phases.md, "introduction"):
 * ends when everyone is ready, a repeat is harmless, each player sees their
 * own role and balance and no one else's, and the balance carries over from
 * the last round's results.
 */
import { boundaryOf, componentState, normalize, phase, replay, replayPhase, script } from "@ibex-tudelft/ibex-core/testing";
import type { PhaseRunResult } from "@ibex-tudelft/ibex-core/testing";
import type { GameSpecificState } from "@game/runtime/GameSpecificState";
import { checkConfiguration } from "../../src/checkConfiguration";
import { RoundBeginningHook } from "../../src/hooks/RoundBeginningHook";
import { PHASES, PLAYERS, ROLE, ROUNDS, bench, boundaries, oneRound, ready, record } from "./kit";

const viewOf = (view: unknown) => view as GameSpecificState;
const runs = new Map<number, PhaseRunResult>();
beforeAll(async () => {
  for (const round of ROUNDS) runs.set(round, await replayPhase(bench(), { record, round, phase: "introduction", state: boundaryOf(boundaries, "introduction", round).before }));
});

describe.each(ROUNDS)("round %i, as recorded", (round) => {
  test("hands on what the full game did", () => {
    expect(normalize(runs.get(round)!.stateAfter)).toEqual(normalize(boundaryOf(boundaries, "introduction", round).after));
  });

  test("ends when every player has said ready, and tells everyone the count", () => {
    const run = runs.get(round)!;
    for (const player of PLAYERS) {
      const state = componentState<{ readyPlayers: number[] }>(run.observation.atEnd("introduction", player, round), "standard:ready");
      expect([...state.readyPlayers].sort((a, b) => a - b)).toEqual(PLAYERS);
    }
    const progress = run.observation.inPhase("introduction", round).filter((d) => d.type === "ready-received");
    expect(progress.every((d) => d.recipients.length === 0)).toBe(true);
    expect(progress.at(-1)!.payload).toEqual({ readyCount: PLAYERS.length, totalExpected: PLAYERS.length });
  });

  test("each player sees their own role and balance, and no one else's", () => {
    const run = runs.get(round)!;
    for (const player of PLAYERS) {
      const view = viewOf(run.observation.atEnd("introduction", player, round));
      const own = (view.properties.computed.own ?? {}) as Record<string, { role: string; balance: number }>;
      expect(Object.keys(own)).toEqual([String(player)]);
      expect(own[player]).toEqual((viewOf(run.stateAfter).properties.computed.own as Record<string, unknown>)[player]);
      expect(own[player]!.role).toBe(ROLE[player]);
      expect(view.properties.computed.totalRounds).toBe(ROUNDS.length);
    }
  });
});

describe("hand-written cases", () => {
  const later = PHASES.filter((p) => p !== "introduction").map((p) => phase(p));

  test("a repeated ready is harmless: the count does not go past the total", async () => {
    const [first, ...rest] = PLAYERS;
    const scripted = script(oneRound).round(phase("introduction", ready(first!), ready(first!), ...rest.map(ready)), ...later).build();
    const { observation } = await replay(bench(), scripted);
    const counts = observation.inPhase("introduction").filter((d) => d.type === "ready-received").map((d) => (d.payload as { readyCount: number }).readyCount);
    expect(Math.max(...counts)).toBe(PLAYERS.length);
    expect(observation.endedAt("introduction")).toBeDefined();
  });

  test("while one player has not said ready, the count stays below the total", async () => {
    const scripted = script(oneRound).round(phase("introduction", ...PLAYERS.map(ready)), ...later).build();
    const { observation } = await replay(bench(), scripted);
    const counts = observation.inPhase("introduction").filter((d) => d.type === "ready-received").map((d) => (d.payload as { readyCount: number }).readyCount);
    expect(counts.slice(0, -1).every((c) => c < PLAYERS.length)).toBe(true);
  });
});

describe("the round's role and balance", () => {
  const stateWith = (results: unknown[]) =>
    ({
      currentRound: results.length + 1,
      properties: { computed: {}, primitive: (record.config as unknown as { properties: { primitive: unknown } }).properties.primitive },
      results,
      players: PLAYERS.map((playerNumber) => ({ playerNumber, role: ROLE[playerNumber] })),
    }) as unknown as GameSpecificState;

  test("the balance is 0 in the first round, and each player has their role", async () => {
    const state = stateWith([]);
    await new RoundBeginningHook(ROUNDS.length).execute(state);
    const own = state.properties.computed.own as Record<string, { role: string; balance: number }>;
    for (const p of PLAYERS) expect(own[p]).toMatchObject({ role: ROLE[p], balance: 0 });
  });

  test("the balance carries over from the last round's results", async () => {
    const settled = (k: number) => ({ settled: { public: {}, players: Object.fromEntries(PLAYERS.map((p) => [p, { payoff: 0, balance: p * k }])) } });
    const state = stateWith([settled(1), settled(7)]);
    await new RoundBeginningHook(ROUNDS.length).execute(state);
    const own = state.properties.computed.own as Record<string, { balance: number }>;
    for (const p of PLAYERS) expect(own[p]!.balance).toBe(p * 7);
  });
});

describe("the configuration", () => {
  const withRoles = (roles: string[]) =>
    ({ ...(record.config as object), players: { definitions: roles.map((role, i) => ({ role, playerNumber: i + 1 })) } }) as never;

  test("the recorded configuration passes; an unknown role is refused", () => {
    expect(() => checkConfiguration(record.config as never)).not.toThrow();
    expect(() => checkConfiguration(withRoles([...PLAYERS.map((p) => ROLE[p]!), "stranger"]))).toThrow(/role|needs/);
  });
});
