import { ComponentRuntime } from "@ibex-tudelft/ibex-core";
import type { ComponentConfiguration } from "@ibex-tudelft/ibex-core";
import type { ResultsState } from "@game/components/results/state/ResultsState";
import { seenBy } from "../../kit/seen";
import type { Settled } from "../../kit/types";

export const RESULTS = "game:components/results";

/** Holds the round's settled result for the results screen, as each player may see it. */
export class ResultsRuntime extends ComponentRuntime<ComponentConfiguration, ResultsState> {
  readonly config: ComponentConfiguration = {};
  state: ResultsState = {};

  constructor(componentName?: string) {
    super(RESULTS, componentName);
  }

  override filterStateForPlayer(playerNumber: number): ResultsState {
    const { settled } = this.state;
    return settled ? ({ settled: seenBy(settled as unknown as Settled, playerNumber) } as unknown as ResultsState) : {};
  }
}
