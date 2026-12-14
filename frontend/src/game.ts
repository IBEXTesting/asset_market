/**
 * The game's screens, one per phase, by phase name (generic screens, worded by
 * text.ts). The server's frontend shows them inside the player's frame
 * (@ibex-tudelft/ibex-std/client PlayerFrame).
 */
import type { GamePhases } from '@ibex-tudelft/ibex-std/client'
import IntroductionPhase from './phases/introduction/IntroductionPhase.vue'
import DecisionPhase from './phases/decision/DecisionPhase.vue'
import ResultsPhase from './phases/results/ResultsPhase.vue'
import Instructions from './Instructions.vue'

export const phases: GamePhases = {
  introduction: IntroductionPhase,
  "trading": DecisionPhase,
  results: ResultsPhase,
}

/** The instructions IBEX shows under the (i) button, at any point of the game. */
export const instructions = Instructions
