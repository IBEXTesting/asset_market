import type { GameSpecificConfiguration } from "@game/configuration/GameSpecificConfiguration";
import { game as rules } from "./kit/game";

/** What the schema cannot say: the seats per role, every seat numbered, and the game's own conditions. Throws, naming the problem. */
export function checkConfiguration(config: GameSpecificConfiguration): void {
  const seats = config.players.definitions.filter((d) => "playerNumber" in d && d.playerNumber !== undefined) as { playerNumber: number; role: string }[];
  if (seats.length !== config.players.definitions.length) throw new Error("[game] players.definitions: every seat needs a playerNumber");
  for (const [role, { min, max }] of Object.entries(rules.roles)) {
    const n = seats.filter((d) => d.role === role).length;
    if (n < min || n > max) throw new Error(`[game] players.definitions: the game needs ${min === max ? `exactly ${min}` : `${min} to ${max}`} ${role}(s), the configuration has ${n}`);
  }
  const unknown = seats.filter((d) => !(d.role in rules.roles));
  if (unknown.length) throw new Error(`[game] players.definitions: unknown role ${unknown[0]!.role}`);
  rules.check?.({ rounds: config.rounds, primitive: (config as unknown as { properties: { primitive: never } }).properties.primitive, players: seats.map(({ playerNumber, role }) => ({ playerNumber, role })) });
}
