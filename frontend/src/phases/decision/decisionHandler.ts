import { playerNumber } from '@ibex-tudelft/ibex-std/client'
import type { ComponentHandler } from '@ibex-tudelft/ibex-std/client'
import type { Fields, Limit } from '../../kit/types'

export interface DecisionViewState {
  deciders: number[]
  decided: number[]
  limit: Limit | undefined
  context: Fields
  mine: unknown
  refusal: string | null
}

export const decisionHandler: ComponentHandler<DecisionViewState> = {
  initial: () => ({ deciders: [], decided: [], limit: undefined, context: {}, mine: undefined, refusal: null }),

  handle(state, type, payload) {
    if (type === 'decision-confirmed') {
      state.mine = payload['value']
      state.refusal = null
    }
    if (type === 'decision-refused') state.refusal = payload['reason'] as string
    if (type === 'decision-progress') state.decided = payload['decided'] as number[]
  },

  fromSnapshot(state, snapshot) {
    const me = String(playerNumber.value)
    state.deciders = (snapshot['deciders'] as number[]) ?? []
    state.decided = (snapshot['decided'] as number[]) ?? []
    state.limit = (snapshot['limits'] as Record<string, Limit>)?.[me]
    state.context = (snapshot['context'] as Record<string, Fields>)?.[me] ?? {}
    state.mine = (snapshot['decisions'] as Record<string, { value: unknown }>)?.[me]?.value
  },
}
