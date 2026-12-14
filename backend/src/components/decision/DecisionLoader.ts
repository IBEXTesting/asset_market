import { ComponentLoader } from "@ibex-tudelft/ibex-core";
import type { ComponentConfiguration, ComponentDependencies, GameEmitter, MessageHandler, ValidateFn } from "@ibex-tudelft/ibex-core";
import { DecisionRuntime } from "./DecisionRuntime";
import { DecideHandler } from "./DecideHandler";

export class DecisionLoader extends ComponentLoader<ComponentConfiguration, DecisionRuntime> {
  readonly dependencies: string[] = [];

  protected create(_config: ComponentConfiguration, componentName?: string): DecisionRuntime {
    return new DecisionRuntime(componentName);
  }

  getHandlers(_deps: ComponentDependencies, runtime: DecisionRuntime, emitter: GameEmitter, validate: ValidateFn): MessageHandler[] {
    return [new DecideHandler(runtime, emitter, validate)];
  }
}
