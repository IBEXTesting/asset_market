"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResultsLoader = void 0;
const ibex_core_1 = require("@ibex-tudelft/ibex-core");
const ResultsRuntime_1 = require("./ResultsRuntime");
/** The results component: no messages; the players send standard:ready. */
class ResultsLoader extends ibex_core_1.ComponentLoader {
    constructor() {
        super(...arguments);
        this.dependencies = [];
    }
    create(_config, componentName) {
        return new ResultsRuntime_1.ResultsRuntime(componentName);
    }
    getHandlers() {
        return [];
    }
}
exports.ResultsLoader = ResultsLoader;
