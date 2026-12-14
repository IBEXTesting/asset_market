/**
 * The whole game, replayed (`npm test`): every phase in a row, as the server
 * plays them, from the recorded game (fixtures/automata.*). The integration
 * check: each phase's own test starts from fixed data; this one checks the
 * phases fit together.
 */
import { expectSameOutcome, outcomeOf, readOutcome, replay } from "@ibex-tudelft/ibex-core/testing";
import { FIXTURE, PHASES, ROUNDS, bench, record } from "./kit";

test("the whole game, replayed, reaches the committed outcome, and again the same", async () => {
  const outcome = outcomeOf(await replay(bench(), record));
  expectSameOutcome(outcome, readOutcome(`${FIXTURE}.outcome.json`));
  expect(outcome.phases.map((p) => p.phase)).toEqual(ROUNDS.flatMap(() => PHASES));
  expectSameOutcome(outcomeOf(await replay(bench(), record)), outcome);
});
