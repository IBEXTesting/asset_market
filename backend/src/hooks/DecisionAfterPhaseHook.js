"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DecisionAfterPhaseHook = void 0;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const DecisionRuntime_1 = require("../components/decision/DecisionRuntime");
/** Hands on each decider's decision, or null for one who did not decide in time. */
class DecisionAfterPhaseHook extends ibex_core_1.Hook {
    constructor(phase) {
        super();
        this.phase = phase;
    }
    async execute(gameState) {
        const { deciders, decisions } = this.getState(gameState, DecisionRuntime_1.DECISION);
        const computed = gameState.properties.computed;
        computed.decisions = { ...(computed.decisions ?? {}), [this.phase]: Object.fromEntries(deciders.map((p) => [p, decisions[p]?.value ?? null])) };
    }
}
exports.DecisionAfterPhaseHook = DecisionAfterPhaseHook;
