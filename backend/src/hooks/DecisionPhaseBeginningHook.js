"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DecisionPhaseBeginningHook = void 0;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const DecisionRuntime_1 = require("../components/decision/DecisionRuntime");
const view_1 = require("../kit/view");
const game_1 = require("../kit/game");
/** Sets who decides in the phase, each decider's limit and what each is shown, by the game's rules. */
class DecisionPhaseBeginningHook extends ibex_core_1.Hook {
    constructor(phase, totalRounds) {
        super();
        this.phase = phase;
        this.totalRounds = totalRounds;
    }
    async execute(gameState) {
        const phase = game_1.game.phases[this.phase];
        const view = (0, view_1.roundView)(gameState, this.totalRounds);
        const state = this.getState(gameState, DecisionRuntime_1.DECISION);
        state.deciders = [...phase.deciders(view)].sort((a, b) => a - b);
        for (const p of state.deciders) {
            state.limits[p] = phase.limit(view, p);
            state.context[p] = phase.context?.(view, p) ?? {};
        }
    }
}
exports.DecisionPhaseBeginningHook = DecisionPhaseBeginningHook;
