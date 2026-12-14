import { ComponentLoader } from "@ibex-tudelft/ibex-core";
import type { ComponentConfiguration, MessageHandler } from "@ibex-tudelft/ibex-core";
import { ResultsRuntime } from "./ResultsRuntime";

/** The results component: no messages; the players send standard:ready. */
export class ResultsLoader extends ComponentLoader<ComponentConfiguration, ResultsRuntime> {
  readonly dependencies: string[] = [];

  protected create(_config: ComponentConfiguration, componentName?: string): ResultsRuntime {
    return new ResultsRuntime(componentName);
  }

  getHandlers(): MessageHandler[] {
    return [];
  }
}
