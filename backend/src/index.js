"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
const GameSpecificExporter_1 = require("./GameSpecificExporter");
const GameSpecificLoader_1 = require("./GameSpecificLoader");
/**
 * Registers this game with the engine, without naming it: the game knows only
 * its id (game.yaml), and whoever loads it knows its organization.
 */
function register(games) {
    games.register((config) => new GameSpecificLoader_1.GameSpecificLoader(config));
    games.registerExporter(new GameSpecificExporter_1.GameSpecificExporter());
}
