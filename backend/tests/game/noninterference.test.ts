/**
 * Who sees what (`npm test`): noninterference checks. In the committed
 * recording one player's decision is changed and the game is replayed: every
 * other player must be shown exactly the same (every message as projected for
 * them, ibex's own included, and the snapshot they would get by asking, after
 * every input) until the phase that reveals it starts, or for the whole game
 * when nothing reveals it.
 *
 * - "trading": a decider's decision is not seen by the other players before the "results" phase.
 */
import { checkNoninterference } from "@ibex-tudelft/ibex-core/testing";
import type { GameRecord } from "@ibex-tudelft/ibex-core/testing";
import { PLAYERS, bench, record } from "./kit";

jest.setTimeout(600_000);

/** A decision changed to another one of the same kind. */
const other = (value: unknown, options: string[]): unknown =>
  typeof value === "number" ? (value > 0 ? value - 1 : value + 1)
    : typeof value === "string" ? options.find((o) => o !== value) ?? value
      : Array.isArray(value) && typeof value[0] === "string" ? [options.find((o) => o !== value[0]) ?? value[0], ...value.slice(1)]
        : Array.isArray(value) ? [(value[0] as number) > 0 ? (value[0] as number) - 1 : (value[0] as number) + 1, ...value.slice(1)] : value;

const changed = (round: number, phase: string, player: number, options: string[]) => (r: GameRecord): GameRecord => {
  const events = r.rounds.find((x) => x.round === round)!.phases.find((p) => p.phase === phase)!.events;
  for (const e of events) {
    if (e.playerNumber !== player || !e.eventKey.endsWith("@decide")) continue;
    const payload = (e.raw as { payload: { value: unknown } }).payload;
    payload.value = other(payload.value, options);
  }
  return r;
};

/** Every recorded decision of a phase: [round, player]. */
const decisionsIn = (phase: string) =>
  record.rounds.flatMap((r) => (r.phases.find((p) => p.phase === phase)?.events ?? []).filter((e) => e.eventKey.endsWith("@decide")).map((e) => [r.round, e.playerNumber] as [number, number]));

const CASES: { phase: string; until: string | null; options: string[]; observers?: (player: number) => number[] }[] = [
  { phase: "trading", until: "results", options: [] },
];

for (const c of CASES) {
  const cases = decisionsIn(c.phase);
  test(`phase "${c.phase}": the recording has decisions to check`, () => expect(cases.length).toBeGreaterThan(0));
  test.each(cases)(`phase "${c.phase}", round %i: player %i's decision is not seen by the others${c.until ? ` before "${c.until}"` : ""}`, async (round, player) => {
    const observers = c.observers?.(player) ?? PLAYERS.filter((p) => p !== player);
    const report = await checkNoninterference(bench(), record, {
      player,
      variant: changed(round, c.phase, player, c.options),
      observers,
      ...(c.until ? { until: { round, phase: c.until, at: "start" as const } } : {}),
    });
    expect(report.changed).toBe(true);
    for (const o of observers) expect(report.compared[o]).toBeGreaterThan(0);
  });
}
