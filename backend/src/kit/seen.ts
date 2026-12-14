import { game as rules } from "./game";
import { defaultSeenBy } from "./types";
import type { Settled } from "./types";

/** The round as one player may see it, by the game's rule (default: the public part and their own entry). */
export const seenBy = (settled: Settled, viewer: number): Settled => (rules.seenBy ?? defaultSeenBy)(settled, viewer);
