/**
 * The data export (`npm test`): the committed test game replayed on a bench
 * that writes its analytics record (the exporter's input on the server), then
 * exported. The plan's two tables ("Data to export") must hold what the game
 * recorded and settled.
 */
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { analyticsRecordOf, readOutcome, replay } from "@ibex-tudelft/ibex-core/testing";
import { GameSpecificExporter } from "../../src/GameSpecificExporter";
import type { Settled } from "../../src/kit/types";
import { FIXTURE, PLAYERS, ROUNDS, bench, record } from "./kit";

const outcome = readOutcome(`${FIXTURE}.outcome.json`) as unknown as { results: { round: number; settled: Settled }[] };
let files: Map<string, string>;
let root: string;
beforeAll(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "game-export-"));
  // projectBench() does not pass analyticsRoot on (ibex 0.16.0), so it is added here.
  const run = await replay({ ...bench(), analyticsRoot: root }, record);
  files = new GameSpecificExporter().export(analyticsRecordOf(root, run.instance));
});
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const table = (suffix: string) => {
  const [, text] = [...files].find(([n]) => n.endsWith(suffix))!;
  const [header, ...rows] = text.split("\n").map((line) => line.split(","));
  return { header: header!, rows: rows.map((r) => Object.fromEntries(header!.map((h, i) => [h, r[i]]))) };
};
const cell = (v: unknown) => (v === null || v === undefined ? "" : Array.isArray(v) ? v.join(" ") : String(v));

test("exports decisions.csv and results.csv, never a name ibex reserves", () => {
  expect([...files.keys()].map((n) => n.replace(/^[^.]+\./, "")).sort()).toEqual(["decisions.csv", "results.csv"]);
});

test("decisions.csv: one row per decision, as sent", () => {
  const { header, rows } = table(".decisions.csv");
  expect(header).toEqual(["game", "round", "phase", "player", "role", "strategy", "decision", "submitted"]);
  for (const r of record.rounds) {
    for (const p of r.phases) {
      for (const e of p.events.filter((x) => x.eventKey.endsWith("@decide"))) {
        const row = rows.find((x) => x["round"] === String(r.round) && x["phase"] === p.phase && x["player"] === String(e.playerNumber))!;
        expect(row["decision"]).toBe(cell((e.raw as { payload: { value: unknown } }).payload.value));
      }
    }
  }
});

test("results.csv: one row per player per round, as settled", () => {
  const { header, rows } = table(".results.csv");
  expect(header.slice(0, 5)).toEqual(["game", "round", "player", "role", "strategy"]);
  expect(header.slice(-2)).toEqual(["payoff", "balance"]);
  expect(rows).toHaveLength(ROUNDS.length * PLAYERS.length);
  for (const { round, settled } of outcome.results) {
    for (const [player, p] of Object.entries(settled.players)) {
      const row = rows.find((x) => x["round"] === String(round) && x["player"] === player)!;
      expect(row).toMatchObject({ payoff: String(p.payoff), balance: String(p.balance) });
    }
  }
});
