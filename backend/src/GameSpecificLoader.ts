/**
 * The game (docs/dev/plan.md), built one phase at a time
 * (docs/dev/phases.md): an introduction, the decision phases of its rules
 * (rules.ts), and the results. The generic parts are the same in every game
 * built this way; rules.ts is this game.
 */
import { GameGenericLoader } from "@ibex-tudelft/ibex-core";
import { PhaseTimeoutLoader, ReadyLoader } from "@ibex-tudelft/ibex-std";
import type { GameSpecificConfiguration } from "@game/configuration/GameSpecificConfiguration";
import { automatons } from "./automata";
import { checkConfiguration } from "./checkConfiguration";
import { DecisionLoader } from "./components/decision/DecisionLoader";
import { DECISION } from "./components/decision/DecisionRuntime";
import { ResultsLoader } from "./components/results/ResultsLoader";
import { RESULTS } from "./components/results/ResultsRuntime";
import { GameSpecificInstance } from "./GameSpecificInstance";
import { DecisionAfterPhaseHook } from "./hooks/DecisionAfterPhaseHook";
import { DecisionPhaseBeginningHook } from "./hooks/DecisionPhaseBeginningHook";
import { ResultsPhaseBeginningHook } from "./hooks/ResultsPhaseBeginningHook";
import { RoundBeginningHook } from "./hooks/RoundBeginningHook";
import { game as rules } from "./kit/game";

type Base = GameGenericLoader<GameSpecificConfiguration>;

export class GameSpecificLoader extends GameGenericLoader<GameSpecificConfiguration> {
  constructor(config: GameSpecificConfiguration) {
    const players = config.players.definitions.filter((p) => "playerNumber" in p && p.playerNumber !== undefined);
    const rounds = config.rounds;
    super({
      components: {
        "standard:ready": new ReadyLoader(players.length),
        "standard:phase_timeout": new PhaseTimeoutLoader(),
        [DECISION]: new DecisionLoader(),
        [RESULTS]: new ResultsLoader(),
      },
      hooks: {
        roundBeginning: [new RoundBeginningHook(rounds)],
        phases: {
          ...Object.fromEntries(Object.keys(rules.phases).map((phase) => [phase, { phaseBeginning: [new DecisionPhaseBeginningHook(phase, rounds)], afterPhase: [new DecisionAfterPhaseHook(phase)] }])),
          results: { phaseBeginning: [new ResultsPhaseBeginningHook(rounds)] },
        },
      },
      automatons,
    });
  }

  override createInstance(...[id, type, config, definition, services]: Parameters<Base["createInstance"]>): GameSpecificInstance {
    checkConfiguration(config);
    return new GameSpecificInstance(id, type, config, definition, this.buildGamePlan(config, definition), services, this.hooks);
  }
}
