/**
 * What a game's rules (../rules.ts) give the generic parts of the game: who
 * decides in each decision phase and within which limits, what each decider
 * is shown, how a round is settled, who sees what of it, and the bots. The
 * generic parts (components, hooks, loader, instance, exporter, bots) are the
 * same in every game built this way; the rules are the game.
 */
export type Value = number | string | number[] | string[];

export interface Limit {
  kind: "integer" | "option" | "integers" | "choices";
  min?: number;
  max?: number;
  options?: string[];
  count?: number;
  total?: number;
}

export type Fields = Record<string, unknown>;

/** What the rules read: the round, the configuration's numbers and every player's position and decisions so far. */
export interface RoundView<P = Fields> {
  round: number;
  totalRounds: number;
  primitive: P;
  players: { playerNumber: number; role: string }[];
  own: Record<string, { role: string; balance: number; private?: Fields }>;
  /** By decision phase, then player number: the decision, or null when the decider did not decide in time. */
  decisions: Record<string, Record<string, Value | null>>;
  /** The earlier rounds, as settled. */
  history: Settled[];
}

export interface PlayerResult {
  payoff: number;
  [field: string]: unknown;
}

export interface Settled {
  public: Fields;
  players: Record<string, PlayerResult & { balance: number }>;
}

/** What a bot sees when it decides: its own snapshot's information, nothing more. */
export interface BotView<P = Fields> {
  player: number;
  role: string;
  round: number;
  primitive: P;
  own: { role: string; balance: number; private?: Fields };
  limit: Limit;
  context: Fields;
  /** Earlier rounds, as this player was shown them. */
  history: Settled[];
}

export interface DecisionPhaseRules<P = Fields> {
  deciders(view: RoundView<P>): number[];
  limit(view: RoundView<P>, player: number): Limit;
  context?(view: RoundView<P>, player: number): Fields;
  /**
   * Refuses a value that fits the limit but the rules do not take (a comprehension
   * question answered wrongly, say): the reason shown to the player, or null to take it.
   * The view's totalRounds is not known here (0).
   */
  refuse?(value: Value, view: RoundView<P>, player: number): string | null;
}

export interface Rules<P = Fields> {
  /** Seats per role: at least min, at most max. */
  roles: Record<string, { min: number; max: number }>;
  /** This round's private information for a player (drawn in advance, read from the configuration). */
  privateOf?(view: RoundView<P>, player: number): Fields | undefined;
  /** The decision phases, by name, in the order they are played. */
  phases: Record<string, DecisionPhaseRules<P>>;
  /** Settles the round: every player's payoff (the balance is added by the game), and what everyone is shown. */
  settle(view: RoundView<P>): { public: Fields; players: Record<string, PlayerResult> };
  /** The round as one player may see it. Default: the public part and their own entry. */
  seenBy?(settled: Settled, viewer: number): Settled;
  /** The configuration's numbers as a player may see them. Default: all of them. */
  hidePrimitive?(primitive: P, viewer: number): P;
  /** What the schema cannot say about a configuration. Throws, naming the problem. */
  check?(config: { rounds: number; primitive: P; players: { playerNumber: number; role: string }[] }): void;
  /** The bots, by strategy: the value to decide in a phase where they decide (undefined: do not decide). */
  bots: Record<string, (phase: string, me: BotView<P>) => Value | undefined>;
}

export const defaultSeenBy = (settled: Settled, viewer: number): Settled => ({
  public: settled.public,
  players: settled.players[viewer] ? { [viewer]: settled.players[viewer]! } : {},
});
