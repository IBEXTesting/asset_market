/**
 * The asset market (docs/dev/plan.md), the call-market variant of its spec
 * (20 Example Experiment Settings, 20_asset_market_bubbles.md). Each period
 * every trader may submit one bid or one ask, with a price and a number of
 * shares; a call market clears at one price; every share then pays the
 * period's dividend (drawn before the session, hidden until then). Cash and
 * shares carry over. Each period a trader's wealth is cash + shares × the
 * period's price; after the last period shares are worth nothing and the
 * trader is paid their cash (the final cash-out).
 */
import type { RoundView, Rules, Settled } from "./kit/types";

export interface Primitive {
  initialCash: number;
  initialShares: number;
  dividends: number[];
  dividendDraws: number[];
  maxPrice: number;
  seed: number;
  /** Whether the traders are shown the fundamental value (the spec's treatment toggle). Default: shown. */
  showFundamentalValue?: boolean;
  /** Unequal endowments: each trader's starting cash and shares, by player number (1 first). Default: everyone gets initialCash and initialShares. */
  endowments?: { cash: number; shares: number }[];
}
type Holding = { cash: number; shares: number };
/** One order: a bid or an ask for a number of shares at a price per share. */
export type Order = { side: "bid" | "ask"; price: number; quantity: number };

const round2 = (x: number) => Math.round(x * 100) / 100;
export const expectedDividend = (s: Pick<Primitive, "dividends">) => round2(s.dividends.reduce((a, b) => a + b, 0) / s.dividends.length);
/** FV_t = (T − t + 1) · E[d]. */
export const fundamental = (s: Pick<Primitive, "dividends">, period: number, periods: number) => round2(Math.max(0, periods - period + 1) * expectedDividend(s));
const fvShown = (s: Primitive) => s.showFundamentalValue !== false;
const endowmentOf = (s: Primitive, p: number): Holding => s.endowments?.[p - 1] ?? { cash: s.initialCash, shares: s.initialShares };
const holdingOf = (v: RoundView<Primitive>, p: number): Holding => {
  const last = v.history.at(-1)?.players[p] as unknown as Holding | undefined;
  return last ? { cash: last.cash, shares: last.shares } : endowmentOf(v.primitive, p);
};
const lastPrice = (history: { public: Record<string, unknown> }[]) => ([...history].reverse().find((r) => typeof r.public["price"] === "number")?.public["price"] as number | undefined) ?? 0;

/**
 * The order a trader's four numbers [bid price, bid shares, ask price, ask shares] stand for, or null.
 * A bid needs both numbers and cash for all its shares; an ask needs both numbers and that many shares.
 * Only one side is taken (the screen lets a trader fill in one); were both filled in, the bid counts.
 */
export function orderOf(value: number[] | null, h: Holding): Order | null {
  if (!value) return null;
  const [bp = 0, bq = 0, ap = 0, aq = 0] = value;
  if (bp > 0 || bq > 0) return bp > 0 && bq > 0 && bp * bq <= h.cash ? { side: "bid", price: bp, quantity: bq } : null;
  if (ap > 0 || aq > 0) return ap > 0 && aq > 0 && aq <= h.shares ? { side: "ask", price: ap, quantity: aq } : null;
  return null;
}

/** Every share bid for, highest first, matched with every share offered, lowest first, while the bid covers the ask (ties: lower player first); one price, the middle of the last matched pair. */
export function clear(orders: Record<string, Order | null>) {
  const units = (side: Order["side"]) => Object.entries(orders).flatMap(([p, o]) => (o?.side === side ? Array.from({ length: o.quantity }, () => ({ p: Number(p), price: o.price })) : []));
  const bids = units("bid").sort((a, b) => b.price - a.price || a.p - b.p);
  const asks = units("ask").sort((a, b) => a.price - b.price || a.p - b.p);
  let q = 0;
  while (q < bids.length && q < asks.length && bids[q]!.price >= asks[q]!.price) q++;
  const price = q ? Math.round((bids[q - 1]!.price + asks[q - 1]!.price) / 2) : 0;
  const count = (xs: { p: number }[]) => xs.slice(0, q).reduce<Record<number, number>>((m, x) => ({ ...m, [x.p]: (m[x.p] ?? 0) + 1 }), {});
  return { price, volume: q, bought: count(bids), sold: count(asks) };
}

/** The spec's bubble measures over the periods so far: RAD, amplitude, duration, turnover. */
function bubbleMeasures(periods: { price: number | null; fundamentalValue: number; volume: number }[], totalShares: number) {
  const traded = periods.filter((r): r is { price: number; fundamentalValue: number; volume: number } => r.price !== null && r.fundamentalValue > 0);
  let duration = 0, run = 0;
  for (const r of periods) { run = r.price !== null && r.price > r.fundamentalValue ? run + 1 : 0; duration = Math.max(duration, run); }
  return {
    rad: round2(traded.reduce((a, r) => a + Math.abs(r.price - r.fundamentalValue) / r.fundamentalValue, 0) / periods.length),
    amplitude: traded.length ? round2(Math.max(...traded.map((r) => r.price - r.fundamentalValue))) : null,
    duration,
    turnover: totalShares > 0 ? round2(periods.reduce((a, r) => a + r.volume, 0) / totalShares) : 0,
  };
}
const MEASURES = ["rad", "amplitude", "duration", "turnover"];
/** The anonymous order book, as "price x shares", best first. */
const book = (orders: Order[], side: Order["side"]) =>
  orders.filter((o) => o.side === side).sort((a, b) => (side === "bid" ? b.price - a.price : a.price - b.price)).map((o) => `${o.price}x${o.quantity}`);

const LAST_PERIODS = 3;
/** Before any trade, bots anchor below the fundamental value, as inexperienced traders open low in Smith, Suchanek and Williams (1988). */
const OPENING = 0.6;
/** What a bot sees in the trading phase (the fundamental value only when it is shown; bots work it out from the dividends). */
type Seen = { cash: number; shares: number; lastPrice: number; period: number; periods: number };
/** A fixed number in [0, 1) for this player, period and stream: the noise trader is reproducible, never Math.random. */
const unit = (seed: number) => {
  let t = (seed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const tradePrices = (history: { public: Record<string, unknown> }[]) => history.map((r) => r.public["price"]).filter((p): p is number => typeof p === "number");
/** A bot's order of one share: [bid price, 1, 0, 0], [0, 0, ask price, 1], or none. */
const bid = (price: number, c: Seen, max: number) => { const b = Math.min(Math.floor(c.cash), max, Math.round(price)); return b > 0 ? [b, 1, 0, 0] : [0, 0, 0, 0]; };
const ask = (price: number, c: Seen) => (c.shares > 0 ? [0, 0, Math.max(1, Math.round(price)), 1] : [0, 0, 0, 0]);

export const rules: Rules<Primitive> = {
  roles: { trader: { min: 2, max: 20 } },
  privateOf: (v, p) => ({ startCash: endowmentOf(v.primitive, p).cash, startShares: endowmentOf(v.primitive, p).shares }),
  phases: {
    trading: {
      deciders: ({ players }) => players.map((p) => p.playerNumber),
      limit: ({ primitive }) => ({ kind: "integers", min: 0, max: primitive.maxPrice, count: 4 }),
      context: (v, p) => ({
        period: v.round,
        periods: v.totalRounds,
        ...(fvShown(v.primitive) ? { fundamentalValue: fundamental(v.primitive, v.round, v.totalRounds) } : {}),
        lastPrice: lastPrice(v.history),
        ...holdingOf(v, p),
      }),
    },
  },
  settle(v) {
    const s = v.primitive, period = v.round, T = v.totalRounds, last = period === T;
    const fv = fundamental(s, period, T);
    const before = Object.fromEntries(v.players.map(({ playerNumber: p }) => [p, holdingOf(v, p)]));
    const sent = Object.fromEntries(v.players.map(({ playerNumber: p }) => [p, (v.decisions["trading"]?.[p] ?? null) as number[] | null]));
    const orders = Object.fromEntries(Object.entries(sent).map(([p, x]) => [p, orderOf(x, before[p]!)]));
    const cleared = clear(orders);
    const price = cleared.volume ? cleared.price : null;
    const dividend = s.dividendDraws[period - 1]!;
    // The price shares are valued at this period: its own, else the last one, else the fundamental value.
    const valuation = price ?? (lastPrice(v.history) || fv);
    const after = Object.fromEntries(Object.entries(before).map(([p, h]) => [p, { ...h }]));
    for (const [p, n] of Object.entries(cleared.bought)) { after[p]!.cash -= n * cleared.price; after[p]!.shares += n; }
    for (const [p, n] of Object.entries(cleared.sold)) { after[p]!.cash += n * cleared.price; after[p]!.shares -= n; }
    for (const h of Object.values(after)) h.cash = round2(h.cash + dividend * h.shares);
    const totalShares = v.players.reduce((a, { playerNumber: p }) => a + endowmentOf(s, p).shares, 0);
    const periods = [...v.history.map((r) => ({ price: r.public["price"] as number | null, fundamentalValue: r.public["fundamentalValue"] as number, volume: r.public["volume"] as number })), { price, fundamentalValue: fv, volume: cleared.volume }];
    return {
      public: {
        period, fundamentalValue: fv, fundamentalValueShown: fvShown(s), price, volume: cleared.volume, dividend,
        bids: book(Object.values(orders).filter((o): o is Order => o !== null), "bid"),
        asks: book(Object.values(orders).filter((o): o is Order => o !== null), "ask"),
        ...bubbleMeasures(periods, totalShares),
      },
      players: Object.fromEntries(v.players.map(({ playerNumber: p }) => {
        const o = orders[p], h = after[p]!, prev = v.history.at(-1)?.players[p] as unknown as { wealth: number; dividends: number } | undefined;
        const start = endowmentOf(s, p);
        // Wealth: cash + shares × the period's price; after the last period shares are worth nothing.
        const wealth = round2(h.cash + (last ? 0 : h.shares * valuation));
        const wealthBefore = prev?.wealth ?? round2(start.cash + start.shares * fundamental(s, 1, T));
        return [p, {
          side: o?.side ?? (sent[p]?.some((x) => x > 0) ? "void" : "none"), orderPrice: o?.price ?? null, orderShares: o?.quantity ?? null,
          bought: cleared.bought[p] ?? 0, sold: cleared.sold[p] ?? 0,
          dividendReceived: round2(dividend * h.shares), dividends: round2((prev?.dividends ?? 0) + dividend * h.shares),
          cash: h.cash, shares: h.shares, wealth, periodReturn: round2(wealth - wealthBefore),
          // The payment is the final cash-out: nothing before the last period, the cash after it.
          payoff: last ? h.cash : 0,
        }];
      })),
    };
  },
  /** Players see the public outcome without the researcher's bubble measures (and without the fundamental value when it is hidden), and only their own entry. */
  seenBy(settled, viewer) {
    const shown = settled.public["fundamentalValueShown"] !== false;
    const pub = Object.fromEntries(Object.entries(settled.public).filter(([k]) => !MEASURES.includes(k) && (shown || k !== "fundamentalValue")));
    return { public: pub, players: settled.players[viewer] ? { [viewer]: settled.players[viewer]! } : {} };
  },
  hidePrimitive: ({ dividendDraws: _drawn, seed: _seed, endowments: _endowments, ...shown }) => shown as Primitive,
  check({ rounds, primitive, players }) {
    if (primitive.dividendDraws.length < rounds) throw new Error("[game] properties.primitive.dividendDraws: one dividend per period is needed");
    if (primitive.dividendDraws.some((d) => !primitive.dividends.includes(d))) throw new Error("[game] properties.primitive.dividendDraws: every draw must be one of the possible dividends");
    if (primitive.endowments && primitive.endowments.length !== players.length) throw new Error("[game] properties.primitive.endowments: one endowment per trader is needed");
  },
  bots: {
    /** Fundamental trader: values a share at its fundamental value; sells one at it once the market prices above it, else bids 10% below it. */
    trader_fundamental: (phase, me) => {
      if (phase !== "trading") return undefined;
      const c = me.context as Seen, fv = fundamental(me.primitive, c.period, c.periods);
      if (c.shares > 0 && (c.lastPrice || fv) > fv) return ask(fv, c);
      return bid(0.9 * fv, c, me.primitive.maxPrice);
    },
    /** Trend follower (Caginalp, Porter and Smith 2000): expects the last price change to repeat; buys while prices rise, sells once they fall. */
    trader_momentum: (phase, me) => {
      if (phase !== "trading") return undefined;
      const c = me.context as Seen, fv = fundamental(me.primitive, c.period, c.periods), p = tradePrices(me.history);
      if (!p.length) return bid(OPENING * fv, c, me.primitive.maxPrice);
      const lastP = p.at(-1)!, trend = p.length > 1 ? lastP - p.at(-2)! : 0, expected = lastP + trend;
      if (trend >= 0 && c.period < c.periods) return bid(1.05 * expected, c, me.primitive.maxPrice);
      return ask(0.95 * expected, c);
    },
    /** Noise trader (zero intelligence, Gode and Sunder 1993), anchored on the last price: half the time asks, else bids, at 70% to 130% of it. */
    trader_noise: (phase, me) => {
      if (phase !== "trading") return undefined;
      const c = me.context as Seen, ref = c.lastPrice || OPENING * fundamental(me.primitive, c.period, c.periods);
      // The dividends paid so far make each session's draws differ, while a replay sees the same ones.
      const paid = me.history.reduce((a, r, k) => a + Number(r.public["dividend"] ?? 0) * (k + 1), 0);
      const price = Math.max(1, Math.round(ref * (0.7 + 0.6 * unit(me.player * 31 + c.period * 977 + paid * 13 + 1))));
      if (c.shares > 0 && unit(me.player * 7919 + c.period * 104729 + paid * 17) < 0.5) return ask(price, c);
      return bid(price, c, me.primitive.maxPrice);
    },
    /** Speculator ("greater fool", old build): bids 10% over the last price until 3 periods before the end, then sells at 90% of the fundamental value. */
    trader_speculator: (phase, me) => {
      if (phase !== "trading") return undefined;
      const c = me.context as Seen, fv = fundamental(me.primitive, c.period, c.periods);
      if (c.period <= c.periods - LAST_PERIODS) return bid(c.lastPrice > 0 ? 1.1 * c.lastPrice : 0.7 * fv, c, me.primitive.maxPrice);
      return ask(0.9 * fv, c);
    },
  },
};

export type { Settled };
