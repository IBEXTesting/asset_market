/** The asset market's wording, for the generic screens (the spec's call-market variant: 20_asset_market_bubbles.md). */
import type { Fields, GameText, RoundRow } from './kit/types'

const n = (x: unknown) => (typeof x === 'number' ? x : 0)
const shown = (p: Fields) => p['showFundamentalValue'] !== false
const expected = (p: Fields) => {
  const d = (p['dividends'] as number[] | undefined) ?? []
  return d.length ? Math.round((d.reduce((a, b) => a + b, 0) / d.length) * 100) / 100 : 0
}
const shares = (k: number) => `${k} ${k === 1 ? 'share' : 'shares'}`
/** "300x2" (the order book's form) as "2 at 300". */
const order = (o: string) => { const [price, q] = o.split('x'); return `${q} at ${price}` }
const lastRow = (rows: RoundRow[]) => rows.at(-1)

export const text: GameText = {
  role: () => 'a trader',
  unit: 'francs',
  instructions: ({ rounds, primitive: s, players, own }) => {
    const start = own.private ?? {}
    const d = s['dividends'] as number[]
    return [
      `You trade shares with ${players - 1} other traders for ${rounds} periods. You start with ${n(start['startCash'])} francs in cash and ${shares(n(start['startShares']))}; what you hold carries over from period to period.`,
      'In every period you may submit one order: a bid to buy shares (the most you would pay per share, and how many shares) or an ask to sell shares (the least you would accept per share, and how many shares). To bid, you need enough cash to pay your price for every share in the bid: a bid for 2 shares at 300 needs 600 francs. To ask, you need to own the shares you offer. If you do not want to trade in a period, leave all fields empty and send the order.',
      'The market then clears all orders at once, at one price: the highest bids are matched with the lowest asks, share by share, while the bid is at least the ask; the price is the middle of the last matched bid and ask. Every matched buyer pays that price per share and every matched seller receives it. After clearing, everyone sees all bids and asks, without names.',
      d.length === 1
        ? `After trading, every share pays a dividend of ${d[0]} francs.`
        : `After trading, every share pays a dividend of ${d.join(', ')} francs, each equally likely (on average ${expected(s)}). The dividends were drawn before the session and are shown only after each period's trading.`,
      shown(s)
        ? `A share's fundamental value is the dividends it is expected to pay over the remaining periods: in period t of ${rounds}, (${rounds} − t + 1) × ${expected(s)}. It falls every period and reaches ${expected(s)} in the last period.`
        : 'Shares pay dividends only until the last period.',
      'Your wealth each period is your cash plus your shares valued at the period\'s price. After the last period\'s dividend, shares are worth nothing: you are paid your cash then (the final cash-out).',
    ]
  },
  phases: {
    trading: {
      title: 'Your order',
      lines: ({ context: c, primitive: s }) => [
        `Period ${c['period']} of ${c['periods']}. You hold ${c['cash']} francs and ${shares(n(c['shares']))}.`,
        [
          shown(s) ? `Fundamental value of a share: ${c['fundamentalValue']}.` : '',
          n(c['lastPrice']) > 0 ? `Last trade price: ${c['lastPrice']}.` : 'No trade yet.',
        ].filter(Boolean).join(' '),
        `Fill in a bid or an ask, not both. You can sell at most ${shares(n(c['shares']))}; a bid of p per share can buy at most ${n(c['cash'])} ÷ p shares. Leave everything empty for no order.`,
      ],
      inputLabel: (_ctx, i) => ['Bid: price per share', 'Bid: number of shares', 'Ask: price per share', 'Ask: number of shares'][i]!,
      submitLabel: 'Send order',
      emptyIsZero: true,
      check: ([bp = 0, bq = 0, ap = 0, aq = 0], { context: c }) => {
        const isBid = bp > 0 || bq > 0, isAsk = ap > 0 || aq > 0
        if (isBid && isAsk) return 'Fill in a bid or an ask, not both.'
        if (isBid && (bp === 0 || bq === 0)) return 'A bid needs a price and a number of shares.'
        if (isAsk && (ap === 0 || aq === 0)) return 'An ask needs a price and a number of shares.'
        if (isBid && bp * bq > n(c['cash'])) return `This bid costs ${bp * bq} francs; you have ${c['cash']}.`
        if (isAsk && aq > n(c['shares'])) return `You have ${shares(n(c['shares']))} to sell.`
        return null
      },
      waiting: () => 'Please wait.',
      decided: (v) => {
        const [bp = 0, bq = 0, ap = 0, aq = 0] = v as number[]
        return bp > 0 ? `Your bid: ${shares(bq)} at ${bp} per share.` : ap > 0 ? `Your ask: ${shares(aq)} at ${ap} per share.` : 'No order.'
      },
    },
  },
  results: ({ public: p, mine, last, primitive: s, rounds, round }) => {
    const lines = [
      p['volume'] ? `${shares(n(p['volume']))} traded at ${p['price']}.` : 'No trade this period.',
      mine['side'] === 'bid' ? `You bid for ${shares(n(mine['orderShares']))} at ${mine['orderPrice']}: you bought ${n(mine['bought'])}.`
        : mine['side'] === 'ask' ? `You asked to sell ${shares(n(mine['orderShares']))} at ${mine['orderPrice']}: you sold ${n(mine['sold'])}.`
        : mine['side'] === 'void' ? 'Your order did not count: not enough cash or shares for it.' : 'You submitted no order.',
      `Dividend: ${p['dividend']} per share; you received ${mine['dividendReceived']} francs (${mine['dividends']} so far).`,
      `You now hold ${mine['cash']} francs and ${shares(n(mine['shares']))}.`,
    ]
    if (!last) {
      lines.push(`Your wealth (cash plus shares at ${n(p['price']) || 'the last price'}): ${mine['wealth']} francs, ${n(mine['periodReturn']) >= 0 ? '+' : ''}${mine['periodReturn']} this period.`)
      lines.push(`${rounds - round} ${rounds - round === 1 ? 'period remains' : 'periods remain'}${shown(s) ? `; a share's fundamental value is now ${Math.round((rounds - round) * expected(s) * 100) / 100}` : ''}.`)
    } else {
      lines.push(`That was the last period: your shares are now worth nothing. Your final cash-out: ${mine['cash']} francs.`)
    }
    return lines
  },
  history: [
    { label: 'Price', value: (r) => String(r.public['price'] ?? '–') },
    { label: 'Value', value: (r) => (r.public['fundamentalValue'] === undefined ? '–' : String(r.public['fundamentalValue'])) },
    { label: 'Volume', value: (r) => String(r.public['volume']) },
    { label: 'Dividend', value: (r) => String(r.public['dividend']) },
    { label: 'Cash', value: (r) => String(r.mine['cash']) },
    { label: 'Shares', value: (r) => String(r.mine['shares']) },
    { label: 'Wealth', value: (r) => String(r.mine['wealth']) },
    { label: 'Return', value: (r) => String(r.mine['periodReturn']) },
  ],
  headline: (own, rows) => {
    const r = lastRow(rows)
    const cash = r ? r.mine['cash'] : own.private?.['startCash']
    const k = r ? n(r.mine['shares']) : n(own.private?.['startShares'])
    return `Cash: ${cash} francs · ${shares(k)}`
  },
  hidePayoff: true,
  tables: ({ public: p }) => {
    const bids = (p['bids'] as string[] | undefined) ?? [], asks = (p['asks'] as string[] | undefined) ?? []
    const rows = Array.from({ length: Math.max(bids.length, asks.length) }, (_, i) => [bids[i] ? order(bids[i]!) : '', asks[i] ? order(asks[i]!) : ''])
    return rows.length ? [{ title: 'All orders this period (shares at price)', columns: ['Bids', 'Asks'], rows }] : []
  },
  charts: (rows, { primitive: s }) => {
    const x = rows.map((r) => r.round)
    const start = (rows[0]?.mine['wealth'] as number) - (rows[0]?.mine['periodReturn'] as number)
    return [
      { title: 'Price by period', x, series: [{ label: 'Price', values: rows.map((r) => (r.public['price'] as number | null) ?? null) }, ...(shown(s) ? [{ label: 'Fundamental value', values: rows.map((r) => r.public['fundamentalValue'] as number), dashed: true }] : [])] },
      { title: 'Your wealth by period', x, series: [{ label: 'Wealth', values: rows.map((r) => r.mine['wealth'] as number) }, { label: 'At the start', values: rows.map(() => start), dashed: true }] },
    ]
  },
}
