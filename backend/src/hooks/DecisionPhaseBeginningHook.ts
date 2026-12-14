import { Hook } from "@ibex-tudelft/ibex-core";
import type { DecisionState } from "@game/components/decision/state/DecisionState";
import type { GameSpecificState } from "@game/runtime/GameSpecificState";
import { DECISION } from "../components/decision/DecisionRuntime";
import { roundView } from "../kit/view";
import { game as rules } from "../kit/game";

/** Sets who decides in the phase, each decider's limit and what each is shown, by the game's rules. */
export class DecisionPhaseBeginningHook extends Hook<GameSpecificState> {
  constructor(private readonly phase: string, private readonly totalRounds: number) {
    super();
  }

  async execute(gameState: GameSpecificState): Promise<void> {
    const phase = rules.phases[this.phase]!;
    const view = roundView(gameState, this.totalRounds);
    const state = this.getState<DecisionState>(gameState, DECISION);
    state.deciders = [...phase.deciders(view)].sort((a, b) => a - b);
    for (const p of state.deciders) {
      state.limits[p] = phase.limit(view, p) as DecisionState["limits"][string];
      state.context[p] = phase.context?.(view, p) ?? {};
    }
  }
}
