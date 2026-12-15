// The asset market's random element, drawn before the session from a seed
// (node scripts/draw.mjs <instance.json> --seed <n>): each period's dividend,
// one of the possible dividends, each equally likely.
export function draw(next, { rounds, primitive }) {
  return { dividendDraws: Array.from({ length: rounds }, () => primitive.dividends[Math.floor(next() * primitive.dividends.length)]) };
}
