/**
 * Saving and restoring a game (ibex 0.11.0; the test is the standard one, the same for every game): every committed recording, saved
 * at several points of every phase (before its first input, halfway, after
 * its last, and while the players think between two inputs), restored as the
 * server restores a save, and played on with the rest of the recording, ends
 * as the recording's own replay does: the same messages, the same views at
 * every phase's end, the same results; at the save point the same state and
 * the same clock. A save the server would refuse (the phase ended on its last
 * input: between two phases) is counted, not played.
 */
import * as fs from "fs";
import * as path from "path";
import { checkSaves, projectBench, readRecord } from "@ibex-tudelft/ibex-core/testing";

const PROJECT = path.resolve(__dirname, "..", "..", "..");
const FIXTURES = path.join(__dirname, "fixtures");
const RECORDINGS = fs.readdirSync(FIXTURES).filter((f) => f.endsWith(".record.json")).map((f) => f.slice(0, -".record.json".length)).sort();

jest.setTimeout(600_000);

test.each(RECORDINGS)("SV01 %s: saved anywhere, restored and played on, it ends as recorded", async (name) => {
  const report = await checkSaves(projectBench({ projectRoot: PROJECT }), readRecord(path.join(FIXTURES, `${name}.record.json`)));
  expect(report.same.length).toBeGreaterThan(0);
  // Refused only where a phase ended on its last input.
  for (const { at } of report.refused) {
    const phase = readRecord(path.join(FIXTURES, `${name}.record.json`)).rounds.find((r) => r.round === at.round)!.phases.find((p) => p.phase === at.phase)!;
    expect(at.inputs).toBe(phase.events.length);
  }
});
