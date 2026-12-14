/**
 * Live games played by automata, timers included (`npm run test:e2e`).
 * Re-record a game with IBEX_RECORD=1 (see the ibex-test-game skill).
 */
const base = require("./jest.config.js");

module.exports = {
  ...base,
  passWithNoTests: true,
  roots: ["<rootDir>/backend/tests/e2e"],
  testPathIgnorePatterns: ["/node_modules/"],
};
