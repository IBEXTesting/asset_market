// The asset market's settlement (docs/dev/plan.md), written again apart from the
// game's code and run period after period from the recorded orders. An order is
// [bid price, bid shares, ask price, ask shares]: a bid counts with both numbers
// and cash for all its shares, an ask with both numbers and that many shares, and
// a filled-in bid wins over an ask. Every share bid for (high to low) is matched
// with every share offered (low to high; ties: lower player number) while the bid
// covers the ask, at the rounded middle of the last matched pair; then each share
// pays the period's drawn dividend. The payment is the final cash-out: 0 until
// the last period, then the trader's cash.
import { oracleOf } from "./oracle-base.mjs";

const cents = (x) => Math.round(x * 100) / 100;
const holdings = new Map();
export default oracleOf({
  question: "Do cash and shares follow the call market and the dividend, and is the payment the cash after the last period?",
  rule({ primitive: s, seats, sent, round, rounds }) {
    if (round === 1) for (const { player } of seats) {
      const e = s.endowments?.[player - 1];
      holdings.set(player, { cash: e ? e.cash : s.initialCash, shares: e ? e.shares : s.initialShares });
    }
    const bids = [], asks = [];
    for (const { player } of seats) {
      const o = sent("trading", player), h = holdings.get(player);
      if (!o) continue;
      const [bp, bq, ap, aq] = o;
      if (bp > 0 || bq > 0) { if (bp > 0 && bq > 0 && bp * bq <= h.cash) for (let k = 0; k < bq; k++) bids.push([player, bp]); }
      else if (ap > 0 && aq > 0 && aq <= h.shares) for (let k = 0; k < aq; k++) asks.push([player, ap]);
    }
    bids.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    asks.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    let q = 0;
    while (q < bids.length && q < asks.length && bids[q][1] >= asks[q][1]) q++;
    const price = q ? Math.round((bids[q - 1][1] + asks[q - 1][1]) / 2) : 0;
    for (const [p] of bids.slice(0, q)) { holdings.get(p).cash -= price; holdings.get(p).shares += 1; }
    for (const [p] of asks.slice(0, q)) { holdings.get(p).cash += price; holdings.get(p).shares -= 1; }
    const d = s.dividendDraws[round - 1];
    for (const h of holdings.values()) h.cash = cents(h.cash + d * h.shares);
    return {
      inputs: { price: q ? price : "no trade", volume: q, dividend: d },
      payoffs: Object.fromEntries(seats.map(({ player }) => [player, round === rounds ? holdings.get(player).cash : 0])),
    };
  },
});
