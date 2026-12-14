import { MessageHandler } from "@ibex-tudelft/ibex-core";
import type { GameEmitter, ValidateFn } from "@ibex-tudelft/ibex-core";
import type { GameGenericState as GameState } from "@standard/games/common/runtime/GameGenericState";
import type { DecideMessage } from "@game/components/decision/messages/client/DecideMessage";
import type { Limit, Value } from "../../kit/types";
import type { DecisionRuntime } from "./DecisionRuntime";
import type { GameSpecificState } from "@game/runtime/GameSpecificState";
import { game as rules } from "../../kit/game";
import { roundView } from "../../kit/view";

export type Refusal = "not yours to decide" | "already decided" | "not a whole number" | "out of range" | "not an option" | "wrong number of entries" | "over the total";

const inRange = (x: number, { min, max }: Limit) => (min === undefined || x >= min) && (max === undefined || x <= max);

/** Why a value does not fit a limit, or null when it does. */
export function misfit(value: Value, limit: Limit): Refusal | null {
  switch (limit.kind) {
    case "integer":
      if (typeof value !== "number" || !Number.isInteger(value)) return "not a whole number";
      return inRange(value, limit) ? null : "out of range";
    case "option":
      return typeof value === "string" && (limit.options ?? []).includes(value) ? null : "not an option";
    case "integers": {
      if (!Array.isArray(value) || value.length !== limit.count) return "wrong number of entries";
      const xs = value as number[];
      if (xs.some((x) => !Number.isInteger(x))) return "not a whole number";
      if (xs.some((x) => !inRange(x, limit))) return "out of range";
      if (limit.total !== undefined && xs.reduce((a, b) => a + b, 0) > limit.total) return "over the total";
      return null;
    }
    case "choices":
      if (!Array.isArray(value) || value.length !== limit.count) return "wrong number of entries";
      return value.every((x) => typeof x === "string" && (limit.options ?? []).includes(x)) ? null : "not an option";
  }
}

/**
 * Takes each decider's one decision. The phase ends when every decider has
 * decided, or at once when nobody decides in it (its other components, a
 * timer, end it otherwise).
 */
export class DecideHandler extends MessageHandler<DecideMessage, DecisionRuntime> {
  private transitionHandle: number | undefined;

  constructor(runtime: DecisionRuntime, emitter: GameEmitter, validate: ValidateFn) {
    super("decide", runtime, emitter, validate);
  }

  override cock(gameState: GameState): void {
    super.cock(gameState);
    // Who decides is set by the phase's beginning hook, after this; when nobody does,
    // the phase ends as soon as it is announced (the phase-complete listener is live by then).
    this.transitionHandle = this.emitter.on("send-envelop", (event) => {
      const type = (event as unknown as { message?: { meta?: { type?: string } } }).message?.meta?.type;
      if (type !== "phase-transition") return;
      if (this.transitionHandle !== undefined) this.emitter.off(this.transitionHandle);
      this.transitionHandle = undefined;
      if (this.component.state.deciders.length === 0) this.complete(gameState);
    });
  }

  override uncock(): void {
    if (this.transitionHandle !== undefined) this.emitter.off(this.transitionHandle);
    this.transitionHandle = undefined;
    super.uncock();
  }

  private complete(gameState: GameState): void {
    this.emitter.emit("phase-complete", { type: "phase-complete", phase: gameState.currentPhase, round: gameState.currentRound });
  }

  handle(message: DecideMessage, gameState: GameState, playerNumber: number): void {
    const { state } = this.component;
    const value = message.payload.value as Value;
    const limit = state.limits[playerNumber];
    const reason: Refusal | string | null = !state.deciders.includes(playerNumber) || !limit
      ? "not yours to decide"
      : state.decisions[playerNumber] !== undefined
        ? "already decided"
        : misfit(value, limit as Limit) ?? rules.phases[gameState.currentPhase]?.refuse?.(value, roundView(gameState as unknown as GameSpecificState, 0), playerNumber) ?? null;
    if (reason) {
      this.sendEnvelop([playerNumber], "decision-refused", { reason });
      return;
    }
    state.decisions[playerNumber] = { value, at: this.component.gametime() };
    state.decided.push(playerNumber);
    this.sendEnvelop([playerNumber], "decision-confirmed", { value });
    this.sendEnvelop([], "decision-progress", { decided: [...state.decided] });
    if (state.deciders.every((p) => state.decisions[p] !== undefined)) this.complete(gameState);
  }
}
