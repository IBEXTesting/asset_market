"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkConfiguration = checkConfiguration;
const game_1 = require("./kit/game");
/** What the schema cannot say: the seats per role, every seat numbered, and the game's own conditions. Throws, naming the problem. */
function checkConfiguration(config) {
    const seats = config.players.definitions.filter((d) => "playerNumber" in d && d.playerNumber !== undefined);
    if (seats.length !== config.players.definitions.length)
        throw new Error("[game] players.definitions: every seat needs a playerNumber");
    for (const [role, { min, max }] of Object.entries(game_1.game.roles)) {
        const n = seats.filter((d) => d.role === role).length;
        if (n < min || n > max)
            throw new Error(`[game] players.definitions: the game needs ${min === max ? `exactly ${min}` : `${min} to ${max}`} ${role}(s), the configuration has ${n}`);
    }
    const unknown = seats.filter((d) => !(d.role in game_1.game.roles));
    if (unknown.length)
        throw new Error(`[game] players.definitions: unknown role ${unknown[0].role}`);
    game_1.game.check?.({ rounds: config.rounds, primitive: config.properties.primitive, players: seats.map(({ playerNumber, role }) => ({ playerNumber, role })) });
}
