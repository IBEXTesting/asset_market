"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DecisionLoader = void 0;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const DecisionRuntime_1 = require("./DecisionRuntime");
const DecideHandler_1 = require("./DecideHandler");
class DecisionLoader extends ibex_core_1.ComponentLoader {
    constructor() {
        super(...arguments);
        this.dependencies = [];
    }
    create(_config, componentName) {
        return new DecisionRuntime_1.DecisionRuntime(componentName);
    }
    getHandlers(_deps, runtime, emitter, validate) {
        return [new DecideHandler_1.DecideHandler(runtime, emitter, validate)];
    }
}
exports.DecisionLoader = DecisionLoader;
