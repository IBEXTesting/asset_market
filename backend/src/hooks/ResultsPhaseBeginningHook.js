"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResultsPhaseBeginningHook = void 0;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const ResultsRuntime_1 = require("../components/results/ResultsRuntime");
const view_1 = require("../kit/view");
const game_1 = require("../kit/game");
/** Settles the round when the results phase begins (the game's rule), adds each payoff to the balance, and keeps the round in results. */
class ResultsPhaseBeginningHook extends ibex_core_1.Hook {
    constructor(totalRounds) {
        super();
        this.totalRounds = totalRounds;
    }
    async execute(gameState) {
        const view = (0, view_1.roundView)(gameState, this.totalRounds);
        const round = game_1.game.settle(view);
        const players = {};
        for (const { playerNumber } of view.players) {
            const mine = round.players[playerNumber] ?? { payoff: 0 };
            players[playerNumber] = { ...mine, balance: Math.round(((view.own[playerNumber]?.balance ?? 0) + mine.payoff) * 100) / 100 };
        }
        const settled = { public: round.public, players };
        this.getState(gameState, ResultsRuntime_1.RESULTS).settled = settled;
        gameState.results.push({ round: gameState.currentRound, timestamp: gameState.gametime ?? 0, settled });
    }
}
exports.ResultsPhaseBeginningHook = ResultsPhaseBeginningHook;
