import { Hook } from "@ibex-tudelft/ibex-core";
import type { DecisionState } from "@game/components/decision/state/DecisionState";
import type { GameSpecificState } from "@game/runtime/GameSpecificState";
import { DECISION } from "../components/decision/DecisionRuntime";

/** Hands on each decider's decision, or null for one who did not decide in time. */
export class DecisionAfterPhaseHook extends Hook<GameSpecificState> {
  constructor(private readonly phase: string) {
    super();
  }

  async execute(gameState: GameSpecificState): Promise<void> {
    const { deciders, decisions } = this.getState<DecisionState>(gameState, DECISION);
    const computed = gameState.properties.computed as { decisions?: Record<string, Record<string, unknown>> };
    computed.decisions = { ...(computed.decisions ?? {}), [this.phase]: Object.fromEntries(deciders.map((p) => [p, decisions[p]?.value ?? null])) };
  }
}
