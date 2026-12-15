"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameSpecificInstance = void 0;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const seen_1 = require("./kit/seen");
const game_1 = require("./kit/game");
const ownEntry = (map, player) => (map && map[player] !== undefined ? { [player]: map[player] } : map && {});
/**
 * A player's snapshot carries the configuration's numbers as they may see
 * them, only their own position and own decisions, and of each settled round
 * what the game's rule shows them.
 */
class GameSpecificInstance extends ibex_core_1.GameInstance {
    filterPropertiesForPlayer(properties, playerNumber) {
        const computed = properties.computed;
        const decisions = computed.decisions && Object.fromEntries(Object.entries(computed.decisions).map(([phase, byPlayer]) => [phase, ownEntry(byPlayer, playerNumber)]));
        const primitive = game_1.game.hidePrimitive ? game_1.game.hidePrimitive(properties.primitive, playerNumber) : properties.primitive;
        return {
            ...properties,
            primitive: primitive,
            computed: { totalRounds: this.config.rounds, own: ownEntry(computed.own, playerNumber), ...(decisions ? { decisions } : {}) },
        };
    }
    filterResultsForPlayer(results, playerNumber) {
        return (results ?? []).map((r) => ({ ...r, settled: (0, seen_1.seenBy)(r.settled, playerNumber) }));
    }
}
exports.GameSpecificInstance = GameSpecificInstance;
