import { Hook } from "@ibex-tudelft/ibex-core";
import type { ResultsState } from "@game/components/results/state/ResultsState";
import type { GameSpecificState } from "@game/runtime/GameSpecificState";
import { RESULTS } from "../components/results/ResultsRuntime";
import type { Settled } from "../kit/types";
import { roundView } from "../kit/view";
import { game as rules } from "../kit/game";

/** Settles the round when the results phase begins (the game's rule), adds each payoff to the balance, and keeps the round in results. */
export class ResultsPhaseBeginningHook extends Hook<GameSpecificState> {
  constructor(private readonly totalRounds: number) {
    super();
  }

  async execute(gameState: GameSpecificState): Promise<void> {
    const view = roundView(gameState, this.totalRounds);
    const round = rules.settle(view);
    const players: Settled["players"] = {};
    for (const { playerNumber } of view.players) {
      const mine = round.players[playerNumber] ?? { payoff: 0 };
      players[playerNumber] = { ...mine, balance: Math.round(((view.own[playerNumber]?.balance ?? 0) + mine.payoff) * 100) / 100 };
    }
    const settled: Settled = { public: round.public, players };
    this.getState<ResultsState>(gameState, RESULTS).settled = settled as unknown as ResultsState["settled"];
    (gameState as unknown as { results: unknown[] }).results.push({ round: gameState.currentRound, timestamp: gameState.gametime ?? 0, settled });
  }
}
