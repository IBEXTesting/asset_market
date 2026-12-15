"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoundBeginningHook = void 0;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const view_1 = require("../kit/view");
const game_1 = require("../kit/game");
/** Writes what every player starts the round with: their role, their balance after the last round (0 in the first), and this round's private information, if the game has any. */
class RoundBeginningHook extends ibex_core_1.Hook {
    constructor(totalRounds) {
        super();
        this.totalRounds = totalRounds;
    }
    async execute(gameState) {
        const view = (0, view_1.roundView)(gameState, this.totalRounds);
        const last = view.history[view.history.length - 1];
        const own = {};
        for (const { playerNumber, role } of view.players)
            own[playerNumber] = { role, balance: last?.players[playerNumber]?.balance ?? 0 };
        view.own = own;
        for (const { playerNumber } of view.players) {
            const mine = game_1.game.privateOf?.(view, playerNumber);
            if (mine !== undefined)
                own[playerNumber].private = mine;
        }
        gameState.properties.computed.own = own;
    }
}
exports.RoundBeginningHook = RoundBeginningHook;
