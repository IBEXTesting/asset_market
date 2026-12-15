"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameSpecificLoader = void 0;
/**
 * The game (docs/dev/plan.md), built one phase at a time
 * (docs/dev/phases.md): an introduction, the decision phases of its rules
 * (rules.ts), and the results. The generic parts are the same in every game
 * built this way; rules.ts is this game.
 */
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const ibex_std_1 = require("@ibex-tudelft/ibex-std");
const automata_1 = require("./automata");
const checkConfiguration_1 = require("./checkConfiguration");
const DecisionLoader_1 = require("./components/decision/DecisionLoader");
const DecisionRuntime_1 = require("./components/decision/DecisionRuntime");
const ResultsLoader_1 = require("./components/results/ResultsLoader");
const ResultsRuntime_1 = require("./components/results/ResultsRuntime");
const GameSpecificInstance_1 = require("./GameSpecificInstance");
const DecisionAfterPhaseHook_1 = require("./hooks/DecisionAfterPhaseHook");
const DecisionPhaseBeginningHook_1 = require("./hooks/DecisionPhaseBeginningHook");
const ResultsPhaseBeginningHook_1 = require("./hooks/ResultsPhaseBeginningHook");
const RoundBeginningHook_1 = require("./hooks/RoundBeginningHook");
const game_1 = require("./kit/game");
class GameSpecificLoader extends ibex_core_1.GameGenericLoader {
    constructor(config) {
        const players = config.players.definitions.filter((p) => "playerNumber" in p && p.playerNumber !== undefined);
        const rounds = config.rounds;
        super({
            components: {
                "standard:ready": new ibex_std_1.ReadyLoader(players.length),
                "standard:phase_timeout": new ibex_std_1.PhaseTimeoutLoader(),
                [DecisionRuntime_1.DECISION]: new DecisionLoader_1.DecisionLoader(),
                [ResultsRuntime_1.RESULTS]: new ResultsLoader_1.ResultsLoader(),
            },
            hooks: {
                roundBeginning: [new RoundBeginningHook_1.RoundBeginningHook(rounds)],
                phases: {
                    ...Object.fromEntries(Object.keys(game_1.game.phases).map((phase) => [phase, { phaseBeginning: [new DecisionPhaseBeginningHook_1.DecisionPhaseBeginningHook(phase, rounds)], afterPhase: [new DecisionAfterPhaseHook_1.DecisionAfterPhaseHook(phase)] }])),
                    results: { phaseBeginning: [new ResultsPhaseBeginningHook_1.ResultsPhaseBeginningHook(rounds)] },
                },
            },
            automatons: automata_1.automatons,
        });
    }
    createInstance(...[id, type, config, definition, services]) {
        (0, checkConfiguration_1.checkConfiguration)(config);
        return new GameSpecificInstance_1.GameSpecificInstance(id, type, config, definition, this.buildGamePlan(config, definition), services, this.hooks);
    }
}
exports.GameSpecificLoader = GameSpecificLoader;
