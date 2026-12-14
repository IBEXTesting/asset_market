# Asset market: game plan

Status: approved by Makig on 2026-12-10, per Makig's request to match the 20 descriptions (review pending)

Built while the researcher (Makig) was away, under their blanket approval of 2026-12-09
("Make all the games in ibex don't ask me any questions"). Every choice below is a
recommendation taken on their behalf and is listed under "Decisions made while Makig was
away" for their review.

Sources:
- the 20 list, setting 20 (`Desktop\IBEXv2\20 Example Experiment Settings\20_asset_market_bubbles.md`)
- the old build on ibex 2.1 (`Desktop\IbexWorking\first-game`, game `asset_market`)
- Smith, Suchanek & Williams (1988), *Bubbles, crashes, and endogenous expectations in experimental spot asset markets*, Econometrica 56(5), 1119–1151

## The game in one paragraph

N traders (4 in the test game, 6 in Play) trade for 15 periods (the spec's standard horizon; the test game plays 6), each starting with 600 in cash and 3 shares (or the configuration's unequal endowments). Each period every trader may submit one order, a bid or an ask, with a price per share and a number of shares; a call market clears the period: every share bid for, highest first, is matched with every share offered, lowest first, while the bid covers the ask, all at one price (the middle of the last matched pair). After clearing everyone sees all bids and asks, without names. Then every share pays a dividend, one of 0, 8, 28 or 60 (expected 24; or one fixed dividend), drawn before the session from a seed and shown only after each period's trading. A share's fundamental value in period t of T is (T − t + 1) · 24 (shown or hidden, per the configuration). A trader's wealth each period is cash + shares × the period's price; after the last period shares are worth nothing and the trader is paid their cash (the final cash-out). Prices above the fundamental value are a bubble; the export carries the spec's bubble measures.

## Roles and players

- One role, **trader**, 2 to 20 seats.
- Cash and shares carry over from period to period; each period is a round.

## Rounds and phases

One round per period: 15 in Play (the description's standard T); the test game plays 6 to keep the tests quick.

| Phase | Purpose | Ends when | Components (standard / custom) |
|---|---|---|---|
| introduction | Instructions with this session's numbers and the player's own role (full text in round 1, a short screen after); each player confirms they are ready | all ready | `standard:ready` |
| trading | Every trader submits one order, a bid or an ask with a price per share and a number of shares, or none, at the same time | every trader has submitted, or the timer (60 s in Play) | `game:components/decision`, `standard:phase_timeout` |
| results | Everyone sees the clearing price and volume, all bids and asks (without names), the dividend, and their own order, trades, dividends, holdings, wealth and return; after the last period, their final cash-out | all ready, or the timer | `game:components/results`, `standard:ready`, `standard:phase_timeout` |

The timeouts are set in the configuration.

## What each phase passes to the next

- **trading → results:** each trader's bid and ask, or null when none in time (no order).
- **results → next period:** the settled period (price, volume, dividend, each trader's cash and shares) in `results`; the next period's holdings start from it.

## Who sees what, and when

- **introduction:** the rules, the possible dividends, the periods, the fundamental value's formula (when shown), their own starting cash and shares.
- **trading:** their own cash and shares, the fundamental value (when shown), the last price, what their cash and shares allow, their own order; how many have submitted.
- **results:** the price, volume, dividend, fundamental value (when shown) and all bids and asks; their own order, trades, dividends, holdings, wealth and return; the price and wealth history; after the last period, the final cash-out.

## Decisions

- **Market:** the spec's call-market variant ("trade via double auction or call market"; SealedOrderForm: one bid or ask, with a quantity; ClearingResultsPanel: all bids and asks revealed after clearing).
- **Numbers:** the old build's (cash 600, 3 shares, dividends 0/8/28/60, highest price 1000), which are the spec's (d ∼ U{0, 8, 28, 60}, E[d] = 24, 15 periods).
- **Wealth and payment (spec):** wealth = cash + shares × P_t each period (PortfolioPanel, WealthEvolutionChart); the payment is the final cash-out, the cash after the last dividend (Phase flow: … → Final cash-out). The data keep the payoff 0 until the last period and the cash then, so a balance is the payment.
- **Options (spec's treatment axes):** the fundamental value shown or hidden (`showFundamentalValue`), a fixed dividend (one value in `dividends`), unequal endowments (`endowments`, one per trader).
- **No orders in time:** no order.
- **Dividends drawn before the session** from a seed (`dividendDraws`, `seed`; `node scripts/draw.mjs <instance> --seed <n>` for a new session), each one of the possible dividends with equal chance; nobody sees a period's dividend before its trading ends (draws.test.ts).

## Data to export

One row per decision and one row per player per round:

- `decisions.csv`: game, round, phase, player, role, strategy, decision, submitted (game time)
- `results.csv`: game, round, player, role, strategy, period, fundamentalValue, fundamentalValueShown, price, volume, dividend, bids, asks, rad, amplitude, duration, turnover, side, orderPrice, orderShares, bought, sold, dividendReceived, dividends, cash, shares, wealth, periodReturn, payoff, balance

## Who plays; what the test games will show

- Play: you with two noise traders, one momentum trader, one fundamental trader and one speculator, 15 periods.
- Bots are an addition: the spec names none. Chosen on 2026-12-11 at Makig's request for bots that produce the classic pattern of Smith, Suchanek & Williams (1988): trader_fundamental (two-sided now: before, it only bought back to its starting shares, so it stopped selling after one trade), trader_momentum (new), trader_noise (new; the old build's random trader, made reproducible), trader_speculator (old build; opens at 0.7 × the fundamental value instead of 1.2 ×). Each trades one share per order.
- All bots open below the fundamental value, as inexperienced traders do in SSW. Expected pattern: prices start below the fundamental value, rise above it as momentum and speculative traders buy, stay above it while the value falls (the bubble), and crash towards it in the last 3 periods.
- Test game: one of each, 6 periods.
- Oracle: a separate call market, from the recorded orders, period after period: holdings, price, dividends and each gain.

## Reused from the old build (ibex 2.1)

| Taken over | Not taken over, and why |
|---|---|
| the clearing rule, numbers, the speculator and the fundamental trader (made two-sided) | the seeded dividend draw (now listed per period) |
| the random trader, as trader_noise (draws fixed by seat and period) | the two-phase buying/selling split (one trading phase instead) |

## What ibex cannot express here, and what we do instead

- **Continuous double auction, short selling, margin buying, futures:** the spec's other variants are built as a separate game, **Asset market (double auction)** (`games/local/asset_market_cda`, 2026-12-11), with its own market component.

## How to run

1. In the workspace (`C:\Users\ataka\Documents\GitHub\local-workspace`) run `npx ibex dev`;
   open http://localhost:5173 and sign in.
2. Pick **Asset market**, then an example: **Automata only** (press Run) or one of the **Play**
   examples (you take one seat; bots play the others).
3. To change the numbers, the rounds or the timers, edit the example in the configuration
   editor before starting (`properties.primitive`, `rounds`, `phaseConfigurations`).
4. Checks, from the game's folder: `npm test` (all replay tests), `npm run test:e2e`
   (one live game), `node ../../../tools/ibex-checks/src/cli.mjs gate . --final`.

Built with the shared game kit (`tools/game-kit`): the generic decision and results
components, screens and tests are the same in every kit game; this game's own parts are
`kit.json`, `backend/src/rules.ts`, `frontend/src/text.ts`, `checks/oracle.mjs`, the
primitive schema and the examples.

## Changed on 2026-12-10 to follow the description

On 2026-12-10 Makig asked for the games to follow the 20 descriptions more closely
(`20 Example Experiment Settings\20_asset_market_bubbles.md`, the same in `Desktop\ALL Past Instu`). What changed, against the description's baseline:

- **15 periods** in Play, the description's standard horizon (before: 10).
- **Dividends drawn** from U{0, 8, 28, 60} (E[d] = 24) by a seed before the session, and hidden until each period's trading ends (before: listed by hand, and readable in the configuration).
- **Orders** (2026-12-11): one bid or ask per period with a number of shares, checked against cash and shares on the screen (before: a bid and an ask of one share each).
- **Results** (2026-12-11): all bids and asks shown after clearing; the dividend received and so far; wealth = cash + shares × price and its change; price and wealth history (before: own orders and cash only).
- **Wealth and payment** (2026-12-11): the payment is the final cash-out (before: a per-period payoff, the change in cash).
- **Options** (2026-12-11): fundamental value shown or hidden, fixed dividend, unequal endowments; bubble measures RAD, amplitude, duration, turnover in the export.

Still different from the description, and why:

- **Call market, not a continuous double auction:** the spec allows either ("trade via double auction or call market"); this game is the call-market variant (SealedBidAssetForm). The double auction, short selling, margin buying and futures are the separate game Asset market (double auction).
- **The test game plays 6 periods**, to keep the tests quick.
- **Charts** only on wide screens; on phones the same numbers are in the tables (the kit's look-and-feel rule).

## Decisions made while Makig was away

1. SSW asset market as the spec's call-market variant, with the old build's numbers.
2. One order per period: a bid or an ask with a number of shares.
3. The screen shows only the trader's own holdings, and all orders without names after clearing.
