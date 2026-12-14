/**
 * Replay tests and per-phase checks (`npm test`): fast, no timers, no network.
 * Live games are in backend/tests/e2e/, run by `npm run test:e2e`
 * (jest.e2e.config.js). See the ibex-test-game skill.
 */
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/backend/tests"],
  testMatch: ["**/*.test.ts"],
  testPathIgnorePatterns: ["/node_modules/", "/backend/tests/e2e/"],
  transform: { "^.+\\.tsx?$": ["ts-jest", { tsconfig: "backend/tsconfig.test.json" }] },
  moduleNameMapper: {
    "^@standard/(.*)$": "<rootDir>/shared/generated/standard/$1",
    "^@game/(.*)$": "<rootDir>/shared/generated/game/$1",
  },
};
