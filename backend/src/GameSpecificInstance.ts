import { GameInstance } from "@ibex-tudelft/ibex-core";
import type { GameSpecificConfiguration } from "@game/configuration/GameSpecificConfiguration";
import type { GameSpecificState } from "@game/runtime/GameSpecificState";
import { seenBy } from "./kit/seen";
import type { Settled } from "./kit/types";
import { game as rules } from "./kit/game";

const ownEntry = <T>(map: Record<string, T> | undefined, player: number) => (map && map[player] !== undefined ? { [player]: map[player]! } : map && {});

/**
 * A player's snapshot carries the configuration's numbers as they may see
 * them, only their own position and own decisions, and of each settled round
 * what the game's rule shows them.
 */
export class GameSpecificInstance extends GameInstance<GameSpecificConfiguration, GameSpecificState> {
  protected override filterPropertiesForPlayer(properties: GameSpecificState["properties"], playerNumber: number): GameSpecificState["properties"] {
    const computed = properties.computed as { own?: Record<string, unknown>; decisions?: Record<string, Record<string, unknown>> };
    const decisions = computed.decisions && Object.fromEntries(Object.entries(computed.decisions).map(([phase, byPlayer]) => [phase, ownEntry(byPlayer, playerNumber)]));
    const primitive = rules.hidePrimitive ? rules.hidePrimitive(properties.primitive as never, playerNumber) : properties.primitive;
    return {
      ...properties,
      primitive: primitive as GameSpecificState["properties"]["primitive"],
      computed: { totalRounds: this.config.rounds, own: ownEntry(computed.own, playerNumber), ...(decisions ? { decisions } : {}) } as GameSpecificState["properties"]["computed"],
    };
  }

  protected override filterResultsForPlayer(results: GameSpecificState["results"], playerNumber: number): GameSpecificState["results"] {
    return (results ?? []).map((r) => ({ ...r, settled: seenBy(r.settled as unknown as Settled, playerNumber) })) as GameSpecificState["results"];
  }
}
