/** Shared by the game's tests: the fixture, the bench, the players and phases of the recorded game. */
import * as fs from "fs";
import * as path from "path";
import { projectBench, readBoundaries, readRecord, send } from "@ibex-tudelft/ibex-core/testing";
import type { GameGenericConfiguration, GameRecord } from "@ibex-tudelft/ibex-core/testing";

export const PROJECT = path.resolve(__dirname, "..", "..", "..");
export const FIXTURE = path.join(__dirname, "fixtures", "automata");
export const bench = () => projectBench({ projectRoot: PROJECT });
export const record = readRecord(`${FIXTURE}.record.json`);
export const boundaries = readBoundaries(`${FIXTURE}.boundaries.json`);
export const DECISION = "game:components/decision";
export const RESULTS = "game:components/results";

const seats = (record.config as unknown as { players: { definitions: { playerNumber: number; role: string }[] } }).players.definitions;
export const PLAYERS = seats.map((s) => s.playerNumber).sort((a, b) => a - b);
export const ROLE: Record<number, string> = Object.fromEntries(seats.map((s) => [s.playerNumber, s.role]));
export const ROUNDS = record.rounds.map((r) => r.round);
export const MANIFEST = JSON.parse(fs.readFileSync(path.join(PROJECT, "shared", "manifests", "manifest.json"), "utf-8")) as { phases: { name: string }[] };
export const PHASES = MANIFEST.phases.map((p) => p.name);

/**
 * The recorded game's configuration, played for one round only. A game whose
 * numbers depend on the number of rounds gives, in one-round.json next to this
 * file, the primitive values that differ for a one-round game.
 */
const ONE_ROUND = path.join(__dirname, "one-round.json");
const recordedConfig = record.config as unknown as { properties: { primitive: Record<string, unknown> } };
export const oneRound = {
  ...(record.config as GameGenericConfiguration),
  rounds: 1,
  properties: { ...recordedConfig.properties, primitive: { ...recordedConfig.properties.primitive, ...(fs.existsSync(ONE_ROUND) ? JSON.parse(fs.readFileSync(ONE_ROUND, "utf-8")) : {}) } },
} as GameGenericConfiguration;

/** Round 1's recorded messages of a phase, to replay them in a script. */
export const recorded = (r: GameRecord, round: number, phase: string) =>
  r.rounds.find((x) => x.round === round)!.phases.find((p) => p.phase === phase)!.events.map(({ type, eventKey, playerNumber, raw }) => ({ type, eventKey, playerNumber, raw }));

export const ready = (player: number) => send(player, "standard:ready", "ready");
export const decide = (player: number, value: unknown) => send(player, DECISION, "decide", { value });

/** A value that fits a limit, and values that do not, with the reason each is refused. */
export interface Limit { kind: "integer" | "option" | "integers" | "choices"; min?: number; max?: number; options?: string[]; count?: number; total?: number }
export const fitting = (l: Limit): unknown =>
  l.kind === "integer" ? (l.min ?? 0) : l.kind === "option" ? l.options![0] : l.kind === "choices" ? Array.from({ length: l.count ?? 1 }, () => l.options![0]) : Array.from({ length: l.count ?? 1 }, () => l.min ?? 0);
export const misfits = (l: Limit): [unknown, string][] =>
  l.kind === "integer"
    ? [[(l.max ?? 0) + 1, "out of range"], [(l.min ?? 0) + 0.5, "not a whole number"]]
    : l.kind === "option"
      ? [["none of these", "not an option"]]
      : l.kind === "choices"
        ? [[Array.from({ length: (l.count ?? 1) + 1 }, () => l.options![0]), "wrong number of entries"], [Array.from({ length: l.count ?? 1 }, () => "none of these"), "not an option"]]
        : [[Array.from({ length: (l.count ?? 1) + 1 }, () => l.min ?? 0), "wrong number of entries"]];
