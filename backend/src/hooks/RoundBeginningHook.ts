import { Hook } from "@ibex-tudelft/ibex-core";
import type { GameSpecificState } from "@game/runtime/GameSpecificState";
import { roundView } from "../kit/view";
import { game as rules } from "../kit/game";

/** Writes what every player starts the round with: their role, their balance after the last round (0 in the first), and this round's private information, if the game has any. */
export class RoundBeginningHook extends Hook<GameSpecificState> {
  constructor(private readonly totalRounds: number) {
    super();
  }

  async execute(gameState: GameSpecificState): Promise<void> {
    const view = roundView(gameState, this.totalRounds);
    const last = view.history[view.history.length - 1];
    const own: Record<string, { role: string; balance: number; private?: Record<string, unknown> }> = {};
    for (const { playerNumber, role } of view.players) own[playerNumber] = { role, balance: last?.players[playerNumber]?.balance ?? 0 };
    view.own = own;
    for (const { playerNumber } of view.players) {
      const mine = rules.privateOf?.(view, playerNumber);
      if (mine !== undefined) own[playerNumber]!.private = mine;
    }
    (gameState.properties.computed as { own?: unknown }).own = own;
  }
}
