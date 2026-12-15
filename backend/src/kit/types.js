"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultSeenBy = void 0;
const defaultSeenBy = (settled, viewer) => ({
    public: settled.public,
    players: settled.players[viewer] ? { [viewer]: settled.players[viewer] } : {},
});
exports.defaultSeenBy = defaultSeenBy;
