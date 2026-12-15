"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roundView = roundView;
/** The rules' view of the game state (no copy: read it, never write it). */
function roundView(gameState, totalRounds) {
    const { properties, currentRound, players } = gameState;
    const computed = properties.computed;
    const results = (gameState.results ?? []).map((r) => r.settled);
    return {
        round: currentRound,
        totalRounds,
        primitive: properties.primitive,
        players: players.map(({ playerNumber, role }) => ({ playerNumber, role: role })),
        own: computed.own ?? {},
        decisions: computed.decisions ?? {},
        history: results,
    };
}
