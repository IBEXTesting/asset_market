"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DecideHandler = void 0;
exports.misfit = misfit;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const game_1 = require("../../kit/game");
const view_1 = require("../../kit/view");
const inRange = (x, { min, max }) => (min === undefined || x >= min) && (max === undefined || x <= max);
/** Why a value does not fit a limit, or null when it does. */
function misfit(value, limit) {
    switch (limit.kind) {
        case "integer":
            if (typeof value !== "number" || !Number.isInteger(value))
                return "not a whole number";
            return inRange(value, limit) ? null : "out of range";
        case "option":
            return typeof value === "string" && (limit.options ?? []).includes(value) ? null : "not an option";
        case "integers": {
            if (!Array.isArray(value) || value.length !== limit.count)
                return "wrong number of entries";
            const xs = value;
            if (xs.some((x) => !Number.isInteger(x)))
                return "not a whole number";
            if (xs.some((x) => !inRange(x, limit)))
                return "out of range";
            if (limit.total !== undefined && xs.reduce((a, b) => a + b, 0) > limit.total)
                return "over the total";
            return null;
        }
        case "choices":
            if (!Array.isArray(value) || value.length !== limit.count)
                return "wrong number of entries";
            return value.every((x) => typeof x === "string" && (limit.options ?? []).includes(x)) ? null : "not an option";
    }
}
/**
 * Takes each decider's one decision. The phase ends when every decider has
 * decided, or at once when nobody decides in it (its other components, a
 * timer, end it otherwise).
 */
class DecideHandler extends ibex_core_1.MessageHandler {
    constructor(runtime, emitter, validate) {
        super("decide", runtime, emitter, validate);
    }
    cock(gameState) {
        super.cock(gameState);
        // Who decides is set by the phase's beginning hook, after this; when nobody does,
        // the phase ends as soon as it is announced (the phase-complete listener is live by then).
        this.transitionHandle = this.emitter.on("send-envelop", (event) => {
            const type = event.message?.meta?.type;
            if (type !== "phase-transition")
                return;
            if (this.transitionHandle !== undefined)
                this.emitter.off(this.transitionHandle);
            this.transitionHandle = undefined;
            if (this.component.state.deciders.length === 0)
                this.complete(gameState);
        });
    }
    uncock() {
        if (this.transitionHandle !== undefined)
            this.emitter.off(this.transitionHandle);
        this.transitionHandle = undefined;
        super.uncock();
    }
    complete(gameState) {
        this.emitter.emit("phase-complete", { type: "phase-complete", phase: gameState.currentPhase, round: gameState.currentRound });
    }
    handle(message, gameState, playerNumber) {
        const { state } = this.component;
        const value = message.payload.value;
        const limit = state.limits[playerNumber];
        const reason = !state.deciders.includes(playerNumber) || !limit
            ? "not yours to decide"
            : state.decisions[playerNumber] !== undefined
                ? "already decided"
                : misfit(value, limit) ?? game_1.game.phases[gameState.currentPhase]?.refuse?.(value, (0, view_1.roundView)(gameState, 0), playerNumber) ?? null;
        if (reason) {
            this.sendEnvelop([playerNumber], "decision-refused", { reason });
            return;
        }
        state.decisions[playerNumber] = { value, at: this.component.gametime() };
        state.decided.push(playerNumber);
        this.sendEnvelop([playerNumber], "decision-confirmed", { value });
        this.sendEnvelop([], "decision-progress", { decided: [...state.decided] });
        if (state.deciders.every((p) => state.decisions[p] !== undefined))
            this.complete(gameState);
    }
}
exports.DecideHandler = DecideHandler;
