"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DecisionRuntime = exports.DECISION = void 0;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
exports.DECISION = "game:components/decision";
const ownEntry = (map, player) => (map[player] !== undefined ? { [player]: map[player] } : {});
/** The decisions of one phase. A player's snapshot carries who decides and who has decided, and only their own limit, context and decision. */
class DecisionRuntime extends ibex_core_1.ComponentRuntime {
    constructor(componentName) {
        super(exports.DECISION, componentName);
        this.config = {};
        this.state = { deciders: [], decided: [], limits: {}, context: {}, decisions: {} };
    }
    filterStateForPlayer(playerNumber) {
        const { deciders, decided, limits, context, decisions } = this.state;
        return { deciders, decided, limits: ownEntry(limits, playerNumber), context: ownEntry(context, playerNumber), decisions: ownEntry(decisions, playerNumber) };
    }
}
exports.DecisionRuntime = DecisionRuntime;
