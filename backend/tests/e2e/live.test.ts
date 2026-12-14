/**
 * The all-automata example played live (`npm run test:e2e`): automata in
 * every seat, timers included. It must record the committed game, the fixed
 * data every replay test reads.
 *
 * After a change that deliberately alters the game, record it again:
 *   IBEX_RECORD=1 npm run test:e2e
 * which rewrites, in backend/tests/game/fixtures/, the record, its outcome
 * and its boundaries (the state handed between phases). Read the outcome's
 * diff, explain it to the researcher, then commit them together.
 */
import * as fs from "fs";
import * as path from "path";
import { playLive, projectBench, readRecord, writeFixtures } from "@ibex-tudelft/ibex-core/testing";
import type { GameRecord, LiveResult } from "@ibex-tudelft/ibex-core/testing";

const PROJECT = path.resolve(__dirname, "..", "..", "..");
const INSTANCE = path.join(PROJECT, "shared", "examples", "automata.json");
const FIXTURE = path.join(PROJECT, "backend", "tests", "game", "fixtures", "automata");
const bench = () => projectBench({ projectRoot: PROJECT });

/** The players' messages, without what differs between runs (times, ids). */
const messagesOf = (record: GameRecord) => record.rounds.map((r) => ({
  round: r.round,
  phases: r.phases.map((p) => ({ phase: p.phase, events: p.events.map(({ eventKey, playerNumber, raw }) => ({ eventKey, playerNumber, raw })) })),
}));

let live: LiveResult;
beforeAll(async () => {
  live = await playLive(bench(), JSON.parse(fs.readFileSync(INSTANCE, "utf-8")));
  if (process.env["IBEX_RECORD"] === "1") await writeFixtures(bench(), live.record, FIXTURE);
}, 60_000);
afterAll(async () => { await live?.stop(); });

test("the live game records the committed game", () => {
  expect(messagesOf(live.record)).toEqual(messagesOf(readRecord(`${FIXTURE}.record.json`)));
});

test("timing (live only): with bots that act at once, no phase waits for its timer", () => {
  const timeouts = live.instance.config.phaseConfigurations as Record<string, Record<string, { seconds: number }>>;
  for (const r of live.record.rounds) {
    for (const p of r.phases) {
      const seconds = timeouts[p.phase]?.["standard:phase_timeout"]?.seconds;
      if (seconds === undefined) continue;
      const started = live.observation.inPhase(p.phase, r.round).find((d) => d.type === "phase-transition")!.at;
      expect(live.observation.endedAt(p.phase, r.round)! - started).toBeLessThan(seconds * 1000);
    }
  }
});
