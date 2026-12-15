"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seenBy = void 0;
const game_1 = require("./game");
const types_1 = require("./types");
/** The round as one player may see it, by the game's rule (default: the public part and their own entry). */
const seenBy = (settled, viewer) => (game_1.game.seenBy ?? types_1.defaultSeenBy)(settled, viewer);
exports.seenBy = seenBy;
