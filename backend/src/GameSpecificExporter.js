"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameSpecificExporter = void 0;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const DecisionRuntime_1 = require("./components/decision/DecisionRuntime");
const ResultsRuntime_1 = require("./components/results/ResultsRuntime");
const cell = (v) => (v === null || v === undefined ? "" : Array.isArray(v) ? v.join(" ") : typeof v === "object" ? JSON.stringify(v).replace(/,/g, ";") : v);
const csv = (header, rows) => [header, ...rows].map((row) => row.map((c) => cell(c)).join(",")).join("\n");
/**
 * The plan's two tables (docs/dev/plan.md, "Data to export"). decisions.csv:
 * one row per decider per decision phase per round. results.csv: one row per
 * player per round, with the round's public outcome and the player's own
 * figures. Times are game time (ms since the game started). ibex adds the
 * record and the behavioral log to every export.
 */
class GameSpecificExporter extends ibex_core_1.GameGenericExporter {
    exportRecord({ gameId, config, rounds }) {
        const seats = config.players.definitions.slice().sort((a, b) => a.playerNumber - b.playerNumber);
        const strategyOf = (s) => s.automaton?.strategy ?? (s.agent ? "agent" : "human");
        const roleOf = (p) => seats.find((s) => s.playerNumber === p)?.role;
        const decisions = rounds.flatMap((round) => round.phases.flatMap(({ phase, components }) => {
            const state = components.find((c) => c.type === DecisionRuntime_1.DECISION)?.state;
            if (!state)
                return [];
            return state.deciders.map((p) => [gameId, round.round, phase, p, roleOf(p), strategyOf(seats.find((s) => s.playerNumber === p)), cell(state.decisions[p]?.value), state.decisions[p]?.at]);
        }));
        const settledRounds = rounds.flatMap((round) => {
            const settled = round.phases.flatMap(({ components }) => components).find((c) => c.type === ResultsRuntime_1.RESULTS)?.state;
            return settled?.settled ? [{ round: round.round, settled: settled.settled }] : [];
        });
        const publicKeys = [...new Set(settledRounds.flatMap(({ settled }) => Object.keys(settled.public)))];
        const ownKeys = [...new Set(settledRounds.flatMap(({ settled }) => Object.values(settled.players).flatMap((p) => Object.keys(p))))].filter((k) => k !== "payoff" && k !== "balance");
        const results = settledRounds.flatMap(({ round, settled }) => seats.map((s) => {
            const mine = settled.players[s.playerNumber] ?? { payoff: 0, balance: 0 };
            return [gameId, round, s.playerNumber, s.role, strategyOf(s), ...publicKeys.map((k) => cell(settled.public[k])), ...ownKeys.map((k) => cell(mine[k])), mine.payoff, mine.balance];
        }));
        return new Map([
            [`${gameId}.decisions.csv`, csv(["game", "round", "phase", "player", "role", "strategy", "decision", "submitted"], decisions)],
            [`${gameId}.results.csv`, csv(["game", "round", "player", "role", "strategy", ...publicKeys, ...ownKeys, "payoff", "balance"], results)],
        ]);
    }
}
exports.GameSpecificExporter = GameSpecificExporter;
