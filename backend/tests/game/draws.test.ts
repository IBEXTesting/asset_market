/**
 * Who sees what: the numbers drawn in advance (`npm test`). In the committed
 * recording one drawn number is changed in the configuration (and in the
 * resolved configuration the replay plays) and the game is replayed with the
 * same messages: every player must be shown exactly the same until the
 * results that reveal it start. This covers the "introduction", every decision
 * phase and the earlier "results": the draw is not seen before.
 *
 * - `dividendDraws` (one per round): hidden until that round's results.
 */
import { checkNoninterference } from "@ibex-tudelft/ibex-core/testing";
import type { GameRecord } from "@ibex-tudelft/ibex-core/testing";
import { PLAYERS, ROUNDS, bench, record } from "./kit";

jest.setTimeout(600_000);
type Primitive = Record<string, unknown>;
const primitive = (record.config as unknown as { properties: { primitive: Primitive } }).properties.primitive;
const LAST = Math.max(...ROUNDS);

/** field: the drawn number; perRound: one per round (an array); values: what it may be ("rounds": 1 to the rounds played). */
const CASES: { field: string; perRound: boolean; values: (number | string)[] | "rounds" }[] = [{"field":"dividendDraws","perRound":true,"values":[0,8,28,60]}];

const valuesOf = (c: (typeof CASES)[number]) => (c.values === "rounds" ? ROUNDS : c.values);
const current = (c: (typeof CASES)[number], round: number) => (c.perRound ? (primitive[c.field] as unknown[])[round - 1] : primitive[c.field]);
const withValue = (c: (typeof CASES)[number], round: number, value: unknown) => (r: GameRecord): GameRecord => {
  const configs = r as unknown as Record<"config" | "resolved", { properties: { primitive: Primitive } } | undefined>;
  for (const k of ["config", "resolved"] as const) {
    const p = configs[k]?.properties.primitive;
    if (!p) continue;
    if (c.perRound) (p[c.field] as unknown[])[round - 1] = value;
    else p[c.field] = value;
  }
  return r;
};

for (const c of CASES) {
  const rounds = c.perRound ? ROUNDS : [LAST];
  test.each(rounds)(`"${c.field}"${c.perRound ? ", round %i" : " (revealed in round %i)"}: no player sees the draw before that round's "results"`, async (round) => {
    const others = valuesOf(c).filter((v) => v !== current(c, round));
    let changed = false;
    for (const value of others) {
      const report = await checkNoninterference(bench(), record, { player: PLAYERS[0]!, variant: withValue(c, round, value), observers: PLAYERS, until: { round, phase: "results", at: "start" } });
      for (const o of PLAYERS) expect(report.compared[o]).toBeGreaterThan(0);
      if (report.changed) { changed = true; break; }
    }
    expect(changed).toBe(true);
  });
}
