/** What this player knows about the session and themselves, from the latest snapshot. */
import { computed } from 'vue'
import { gameComputed, gamePlayers, gameProperties, gameResults, playerNumber } from '@ibex-tudelft/ibex-std/client'
import type { Fields, Own, RoundRow } from './kit/types'

export const own = computed(() => ((gameComputed.value?.['own'] ?? {}) as Record<string, Own>)[String(playerNumber.value)])
export const totalRounds = computed(() => (gameComputed.value?.['totalRounds'] as number | undefined) ?? 0)
export const primitive = computed(() => (gameProperties.value?.['primitive'] ?? {}) as Fields)
export const playerCount = computed(() => gamePlayers.value.length)

/** This player's settled rounds so far, oldest first: the public outcome and their own entry. */
export const myRounds = computed<RoundRow[]>(() =>
  (gameResults.value as { round: number; settled: { public: Fields; players: Record<string, RoundRow['mine']> } }[])
    .filter((r) => r.settled.players[String(playerNumber.value)])
    .map(({ round, settled }) => ({ round, public: settled.public, mine: settled.players[String(playerNumber.value)]! })),
)
