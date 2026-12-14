/** What a game's screen texts (../text.ts) give the generic screens. */
export type Fields = Record<string, unknown>

export interface Limit { kind: 'integer' | 'option' | 'integers' | 'choices'; min?: number; max?: number; options?: string[]; count?: number; total?: number }

export interface Own { role: string; balance: number; private?: Fields }

export interface IntroContext { rounds: number; primitive: Fields; role: string; players: number; own: Own }
export interface PhaseContext { round: number; rounds: number; primitive: Fields; role: string; own: Own; context: Fields; limit: Limit | undefined }
export interface RoundRow { round: number; public: Fields; mine: Fields & { payoff: number; balance: number } }
export interface ResultsContext extends RoundRow { rounds: number; primitive: Fields; role: string; last: boolean }

export interface PhaseText {
  /** The heading of the phase's screen. */
  title: string
  /** What a decider reads before deciding: what they are shown and what deciding does. */
  lines(ctx: PhaseContext): string[]
  /** The label of the number field(s), or of each entry of a list. */
  inputLabel?: (ctx: PhaseContext, index: number) => string
  /** The button's text, for an option. */
  optionLabel?: (option: string, ctx: PhaseContext) => string
  /** The send button's text, for numbers. */
  submitLabel?: string
  /** What a player who does not decide in this phase reads. */
  waiting(ctx: PhaseContext): string
  /** How a decision taken is shown back to its decider. */
  decided(value: unknown, ctx: PhaseContext): string
  /** Optional, for a list of numbers: an empty field counts as 0. */
  emptyIsZero?: boolean
  /** Optional, for a list of numbers: why the entries cannot be sent (shown, and the send button disabled), or null. */
  check?(values: number[], ctx: PhaseContext): string | null
}

/** A small table under the results (optional, GameText.tables). */
export interface Table { title: string; columns: string[]; rows: (string | number)[][] }
/** A line chart over the rounds (optional, GameText.charts); left out on phones, so its numbers must also be in a table. */
export interface Chart { title: string; x: number[]; series: { label: string; values: (number | null)[]; dashed?: boolean }[] }

export interface GameText {
  /** The name of a role, as the players read it ("the proposer"). */
  role(role: string): string
  /** The unit payoffs are in ("tokens", "points"). */
  unit: string
  /** The instructions of round 1, one paragraph per line. */
  instructions(ctx: IntroContext): string[]
  /** The decision phases' texts, by phase name. */
  phases: Record<string, PhaseText>
  /** The round's results for this player, one line each. */
  results(ctx: ResultsContext): string[]
  /** The columns of the player's own table of rounds. */
  history: { label: string; value(row: RoundRow): string }[]
  /** Optional: the line at the top of every screen, in place of "Balance: …" (rows: this player's settled rounds so far). */
  headline?(own: Own, rows: RoundRow[]): string
  /** Optional: leave out the generic payoff and balance lines and columns, when the game's own lines say what the player earns. */
  hidePayoff?: boolean
  /** Optional: tables under the round's results. */
  tables?(ctx: ResultsContext, rows: RoundRow[]): Table[]
  /** Optional: charts over the rounds, under the results (wide screens only). */
  charts?(rows: RoundRow[], ctx: ResultsContext): Chart[]
}

export const signed = (n: number) => (n > 0 ? `+${n}` : String(n))
