# Asset market: phase contracts

One contract per phase, in the order played. Agreed under the researcher's blanket approval
of 2026-12-09 (review pending). The generic parts (decision and results components, the
screens) come from the shared game kit; the rules are `backend/src/rules.ts`.

## introduction

| | |
|---|---|
| **Purpose** | Each player reads the instructions with this session's numbers and their own role, then confirms they are ready. Full instructions in round 1; from round 2 a short screen (round, role, balance) |
| **Components** | `standard:ready` |
| **Players send** | `ready` (each player; a repeat is harmless) |
| **Server sends** | `ready-received {readyCount, totalExpected}` to everyone |
| **Stores** | `standard:ready`: the players who are ready |
| **Ends when** | every player is ready (no timer) |
| **Reads** | the configuration (rounds, numbers); each seat's role; the last round's results (balances) |
| **Writes for later phases** | `computed.own`: each player's role and balance at the start of the round |
| **Each player may see** | the rules; the possible dividends; the number of periods; the period; their own balance. Other traders' holdings are left off the screen for simplicity. **Not** the drawn dividends (draws.test.ts) |
| **Automata** | every strategy sends `ready` at once |
| **Test** | `backend/tests/game/introduction.test.ts` |
| **Status** | agreed by Makig on 2026-12-10, per Makig's request to match the spec; review pending |

## trading

| | |
|---|---|
| **Purpose** | Every trader submits one order, a bid or an ask with a price per share and a number of shares, or none, at the same time |
| **Components** | `game:components/decision`, `standard:phase_timeout` |
| **Players send** | `decide {value}`: four whole numbers [bid price, bid shares, ask price, ask shares] from 0 to the highest price; one side filled in, or none, once. Refused with a reason: by a player who does not decide here ("not yours to decide"), a second time ("already decided"), not whole numbers, outside 0 to the highest price ("out of range"), not exactly four ("wrong number of entries"). The screen does not let a trader send both sides, a price without a number of shares, a bid they cannot pay or an ask for more shares than they hold; were such an order sent, it would not count (both sides: only the bid) |
| **Server sends** | `decision-confirmed {value}` to the decider; `decision-refused {reason}` to the sender; `decision-progress {decided}` (who has decided, not what) to everyone |
| **Stores** | `DecisionState`: the deciders (every trader), who has decided, each decider's limit and context, each decision with its game time |
| **Ends when** | every trader has submitted, or the timer (60 s in Play) |
| **Reads** | each trader's cash and shares (the last period's results, or the start), the period, the fundamental value (when shown), the last trade price |
| **Writes for later phases** | `computed.decisions.trading`: each decider's decision, or null when none in time (no bid and no ask) |
| **Each player may see** | each trader: their own cash and shares, the fundamental value (when shown), the last price, what their cash and shares allow, their own order, and how many have submitted; **not** another trader's orders before the results (the spec's sealed call market) |
| **Automata** | each bot orders one share. trader_fundamental values a share at the fundamental value: asks it when it holds a share and the last price (the fundamental value before any trade) is above it, else bids 0.9 × it; trader_momentum (Caginalp, Porter & Smith 2000) expects the last price change to repeat (last price + last change): bids 1.05 × that while prices rise or stay level (0.6 × the fundamental value before any trade; not in the last period), asks 0.95 × that once they fall; trader_noise (zero intelligence, Gode & Sunder 1993) anchored on the last price (0.6 × the fundamental value before any trade): in each period, by a fixed draw from its seat, the period and the dividends paid so far (so sessions differ, and a replay is the same), asks or bids at 70% to 130% of it; trader_speculator bids 1.1 × the last price (0.7 × the fundamental value before any trade) until 3 periods before the end, then asks 0.9 × the fundamental value. Bots work the fundamental value out from the dividends, so they trade the same when it is hidden. Every bid is capped by the bot's cash and the highest price |
| **Test** | `backend/tests/game/trading.test.ts` |
| **Status** | agreed by Makig on 2026-12-10, per Makig's request to match the spec; review pending |

## results

| | |
|---|---|
| **Purpose** | Everyone sees the clearing price and volume, all bids and asks (without names), the dividend, and their own order, trades, dividends, holdings, wealth and return; after the last period, their final cash-out |
| **Components** | `game:components/results`, `standard:ready`, `standard:phase_timeout` |
| **Players send** | `ready` (each player; a repeat is harmless) |
| **Server sends** | the snapshot with the settled round as the player may see it; `ready-received {readyCount, totalExpected}` to everyone |
| **Stores** | `ResultsState.settled`: public (period, fundamental value (when shown), price, volume, dividend, all bids and asks; the bubble measures RAD, amplitude, duration and turnover so far (researchers only)); each player's side, orderPrice, orderShares, bought, sold, dividendReceived, dividends (so far), cash, shares, wealth, periodReturn, payoff and balance |
| **Ends when** | every player is ready, or the timer |
| **Reads** | `computed.decisions` of trading; each player's balance (`computed.own`); the configuration |
| **Writes for later phases** | appends the settled round to `results`; the next round's balances start from it |
| **Settles** | an order counts only with both its numbers, a bid only with cash for all its shares, an ask only with that many shares, and only one side (the bid when both). Every share bid for (highest first) is matched with every share offered (lowest first; ties by player number) while bid ≥ ask; the price is the middle (rounded) of the last matched pair; each matched buyer pays it per share, each seller receives it. Then every share pays the period's dividend. Wealth = cash + shares × the period's price (the last price when nothing traded; the fundamental value before any trade), and 0 for shares after the last period; return = the change in wealth (from cash + shares × the first fundamental value at the start). Payoff = the final cash-out: 0 until the last period, then the cash |
| **Each player may see** | everyone: the price, the volume, the dividend, the fundamental value (when shown) and all bids and asks without names; their own order, trades, dividends, cash, shares, wealth and return; their own price and wealth history (tables, and charts on wide screens). Other traders' holdings are left off the screen; the bubble measures are for the researcher |
| **Automata** | every strategy sends `ready` at once |
| **Test** | `backend/tests/game/results.test.ts` |
| **Status** | agreed by Makig on 2026-12-10, per Makig's request to match the spec; review pending |
