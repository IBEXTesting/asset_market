"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.automatons = exports.STRATEGIES = void 0;
/**
 * The bots of the plan (docs/dev/plan.md, "Who plays"), one per strategy of
 * the game's rules. In the introduction and the results every bot says ready;
 * in a decision phase where it decides, it decides at once by its strategy,
 * from what its own snapshot shows it (nothing else).
 */
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const DecisionRuntime_1 = require("../components/decision/DecisionRuntime");
const game_1 = require("../kit/game");
const readyLayer = {
    onPhaseStart(_snapshot, send) {
        send("standard:ready", "ready", {});
    },
};
const decideLayer = (strategy, phase) => ({
    onPhaseStart(s, send) {
        const state = s.phaseSnapshot?.find((e) => e.key.type === DecisionRuntime_1.DECISION)?.value.state;
        if (!state || !state.deciders.includes(s.playerNumber))
            return;
        const me = {
            player: s.playerNumber,
            role: s.role,
            round: s.currentRound,
            primitive: s.properties.primitive,
            own: s.properties.computed.own?.[s.playerNumber] ?? { role: s.role, balance: 0 },
            limit: state.limits[s.playerNumber],
            context: state.context[s.playerNumber] ?? {},
            history: (s.results ?? []).map((r) => r.settled),
        };
        const value = game_1.game.bots[strategy]?.(phase, me);
        if (value !== undefined)
            send(DecisionRuntime_1.DECISION, "decide", { value });
    },
});
const bot = (strategy) => (getSnapshot) => new ibex_core_1.PhaseAwareScript(getSnapshot, {
    introduction: new ibex_core_1.PhaseLayeredStrategy((raw) => raw, [readyLayer]),
    ...Object.fromEntries(Object.keys(game_1.game.phases).map((phase) => [phase, new ibex_core_1.PhaseLayeredStrategy((raw) => raw, [decideLayer(strategy, phase)])])),
    results: new ibex_core_1.PhaseLayeredStrategy((raw) => raw, [readyLayer]),
});
exports.STRATEGIES = Object.keys(game_1.game.bots);
exports.automatons = Object.fromEntries(exports.STRATEGIES.map((s) => [s, bot(s)]));
