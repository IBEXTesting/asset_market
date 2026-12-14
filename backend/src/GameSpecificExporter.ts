import { GameGenericExporter } from "@ibex-tudelft/ibex-core";
import type { DecisionState } from "@game/components/decision/state/DecisionState";
import type { ResultsState } from "@game/components/results/state/ResultsState";
import type { GameSpecificConfiguration } from "@game/configuration/GameSpecificConfiguration";
import { DECISION } from "./components/decision/DecisionRuntime";
import { RESULTS } from "./components/results/ResultsRuntime";
import type { Settled } from "./kit/types";

/** The part of the game's analytics record that is exported. */
export interface ExportedRecord {
  gameId: string | number;
  config: GameSpecificConfiguration;
  rounds: { round: number; phases: { phase: string; components: { type: string; state: unknown }[] }[] }[];
}

type Cell = string | number | boolean | null | undefined;
const cell = (v: unknown): Cell => (v === null || v === undefined ? "" : Array.isArray(v) ? v.join(" ") : typeof v === "object" ? JSON.stringify(v).replace(/,/g, ";") : (v as Cell));
const csv = (header: string[], rows: Cell[][]) => [header, ...rows].map((row) => row.map((c) => cell(c)).join(",")).join("\n");

/**
 * The plan's two tables (docs/dev/plan.md, "Data to export"). decisions.csv:
 * one row per decider per decision phase per round. results.csv: one row per
 * player per round, with the round's public outcome and the player's own
 * figures. Times are game time (ms since the game started). ibex adds the
 * record and the behavioral log to every export.
 */
export class GameSpecificExporter extends GameGenericExporter<ExportedRecord> {
  protected exportRecord({ gameId, config, rounds }: ExportedRecord): Map<string, string> {
    const seats = (config.players.definitions as { playerNumber: number; role: string; automaton?: { strategy?: string }; agent?: unknown }[]).slice().sort((a, b) => a.playerNumber - b.playerNumber);
    const strategyOf = (s: (typeof seats)[number]) => s.automaton?.strategy ?? (s.agent ? "agent" : "human");
    const roleOf = (p: number) => seats.find((s) => s.playerNumber === p)?.role;

    const decisions = rounds.flatMap((round) =>
      round.phases.flatMap(({ phase, components }) => {
        const state = components.find((c) => c.type === DECISION)?.state as DecisionState | undefined;
        if (!state) return [];
        return state.deciders.map((p): Cell[] => [gameId, round.round, phase, p, roleOf(p), strategyOf(seats.find((s) => s.playerNumber === p)!), cell(state.decisions[p]?.value), state.decisions[p]?.at]);
      }),
    );

    const settledRounds = rounds.flatMap((round) => {
      const settled = round.phases.flatMap(({ components }) => components).find((c) => c.type === RESULTS)?.state as ResultsState | undefined;
      return settled?.settled ? [{ round: round.round, settled: settled.settled as unknown as Settled }] : [];
    });
    const publicKeys = [...new Set(settledRounds.flatMap(({ settled }) => Object.keys(settled.public)))];
    const ownKeys = [...new Set(settledRounds.flatMap(({ settled }) => Object.values(settled.players).flatMap((p) => Object.keys(p))))].filter((k) => k !== "payoff" && k !== "balance");
    const results = settledRounds.flatMap(({ round, settled }) =>
      seats.map((s): Cell[] => {
        const mine = settled.players[s.playerNumber] ?? { payoff: 0, balance: 0 };
        return [gameId, round, s.playerNumber, s.role, strategyOf(s), ...publicKeys.map((k) => cell(settled.public[k])), ...ownKeys.map((k) => cell(mine[k])), mine.payoff, mine.balance];
      }),
    );

    return new Map([
      [`${gameId}.decisions.csv`, csv(["game", "round", "phase", "player", "role", "strategy", "decision", "submitted"], decisions)],
      [`${gameId}.results.csv`, csv(["game", "round", "player", "role", "strategy", ...publicKeys, ...ownKeys, "payoff", "balance"], results)],
    ]);
  }
}
