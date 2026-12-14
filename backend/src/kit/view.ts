import type { GameSpecificState } from "@game/runtime/GameSpecificState";
import type { RoundView, Settled, Value } from "./types";

/** The rules' view of the game state (no copy: read it, never write it). */
export function roundView(gameState: GameSpecificState, totalRounds: number): RoundView {
  const { properties, currentRound, players } = gameState;
  const computed = properties.computed as { own?: RoundView["own"]; decisions?: Record<string, Record<string, Value | null>> };
  const results = ((gameState as { results?: { settled: Settled }[] }).results ?? []).map((r) => r.settled);
  return {
    round: currentRound,
    totalRounds,
    primitive: properties.primitive as unknown as RoundView["primitive"],
    players: players.map(({ playerNumber, role }) => ({ playerNumber, role: role as string })),
    own: computed.own ?? {},
    decisions: computed.decisions ?? {},
    history: results,
  };
}
