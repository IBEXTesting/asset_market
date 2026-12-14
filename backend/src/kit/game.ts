import { rules } from "../rules";
import type { Rules } from "./types";

/** The game's rules, as the generic parts read them (their numbers untyped). */
export const game = rules as unknown as Rules;
