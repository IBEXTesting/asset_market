import { ComponentRuntime } from "@ibex-tudelft/ibex-core";
import type { ComponentConfiguration } from "@ibex-tudelft/ibex-core";
import type { DecisionState } from "@game/components/decision/state/DecisionState";

export const DECISION = "game:components/decision";

const ownEntry = <T>(map: Record<string, T>, player: number): Record<string, T> => (map[player] !== undefined ? { [player]: map[player]! } : {});

/** The decisions of one phase. A player's snapshot carries who decides and who has decided, and only their own limit, context and decision. */
export class DecisionRuntime extends ComponentRuntime<ComponentConfiguration, DecisionState> {
  readonly config: ComponentConfiguration = {};
  state: DecisionState = { deciders: [], decided: [], limits: {}, context: {}, decisions: {} };

  constructor(componentName?: string) {
    super(DECISION, componentName);
  }

  override filterStateForPlayer(playerNumber: number): DecisionState {
    const { deciders, decided, limits, context, decisions } = this.state;
    return { deciders, decided, limits: ownEntry(limits, playerNumber), context: ownEntry(context, playerNumber), decisions: ownEntry(decisions, playerNumber) };
  }
}
