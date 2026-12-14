import type { GameRegistry } from "@ibex-tudelft/ibex-core";
import { GameSpecificExporter } from "./GameSpecificExporter";
import { GameSpecificLoader } from "./GameSpecificLoader";

/**
 * Registers this game with the engine, without naming it: the game knows only
 * its id (game.yaml), and whoever loads it knows its organization.
 */
export function register(games: GameRegistry): void {
  games.register((config) => new GameSpecificLoader(config as never));
  games.registerExporter(new GameSpecificExporter());
}
