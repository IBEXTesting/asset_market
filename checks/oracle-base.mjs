// The frame every kit game's oracle (checks/oracle.mjs) uses: it reads each
// player's recorded decisions (the messages sent, not what the game handed
// on), asks the game's rule, written again in oracle.mjs, for each player's
// payoff, adds the payoffs up to balances, and makes one card per round
// comparing that with what the game settled.
export function oracleOf({ question, rule }) {
  return function oracle({ config, rounds, record }) {
    const seats = config.players.definitions.map((s) => ({ player: s.playerNumber, role: s.role }));
    const balance = Object.fromEntries(seats.map((s) => [s.player, 0]));
    const history = [];
    return rounds.map((r) => {
      const phases = record.rounds.find((x) => x.round === r.round)?.phases ?? [];
      /** The decision a player sent in a phase this round, or undefined. */
      const sent = (phase, player) => phases.find((p) => p.phase === phase)?.events.find((e) => e.playerNumber === player && e.eventKey.endsWith("@decide"))?.raw.payload.value;
      const { inputs, payoffs } = rule({ primitive: config.properties.primitive, seats, round: r.round, rounds: config.rounds, sent, history });
      history.push({ round: r.round, payoffs, inputs });
      const expected = {}, actual = {};
      for (const { player } of seats) {
        balance[player] = Math.round((balance[player] + payoffs[player]) * 100) / 100;
        expected[player] = { payoff: payoffs[player], balance: balance[player] };
        const mine = r.results?.settled?.players?.[player];
        actual[player] = { payoff: mine?.payoff, balance: mine?.balance };
      }
      return { phase: "results", round: r.round, question, inputs, expected, actual };
    });
  };
}
