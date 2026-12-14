/**
 * Branch isolation (ibex 0.16.0, the headless contract's invariant 3): every
 * committed recording forked (saved early, restored twice) and saved again
 * later, all the branches restored at once in one server and played on
 * concurrently, their inputs interleaved: each ends as its recording's own
 * replay does alone (the same messages to each seat, the same views at every
 * phase's end, the same results). Nothing of one game reaches another.
 */
import * as fs from "fs";
import * as path from "path";
import { checkIsolation, projectBench, readRecord } from "@ibex-tudelft/ibex-core/testing";

const PROJECT = path.resolve(__dirname, "..", "..", "..");
const FIXTURES = path.join(__dirname, "fixtures");
const RECORDINGS = fs.readdirSync(FIXTURES).filter((f) => f.endsWith(".record.json")).sort();

jest.setTimeout(600_000);

test("IS01: every recording's branches at once in one server, each ends as recorded", async () => {
  const report = await checkIsolation(projectBench({ projectRoot: PROJECT }), RECORDINGS.map((f) => readRecord(path.join(FIXTURES, f))));
  expect(report.branches.length).toBeGreaterThanOrEqual(2);
  expect(report.interleaved).toBe(true);
});
