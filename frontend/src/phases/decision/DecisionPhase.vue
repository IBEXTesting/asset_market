<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { currentPhase, currentRound, playerNumber, usePhaseComponent } from '@ibex-tudelft/ibex-std/client'
import type { PhaseContext } from '../../kit/types'
import { myRounds, own, primitive, totalRounds } from '../../own'
import { text } from '../../text'
import { decisionHandler } from './decisionHandler'

const { state, send } = usePhaseComponent('game:components/decision', decisionHandler)

const phaseText = computed(() => text.phases[currentPhase.value])
const ctx = computed<PhaseContext | undefined>(() =>
  own.value && { round: currentRound.value, rounds: totalRounds.value, primitive: primitive.value, role: own.value.role, own: own.value, context: state.value.context, limit: state.value.limit },
)
const deciding = computed(() => playerNumber.value !== null && state.value.deciders.includes(playerNumber.value))
const decided = computed(() => state.value.mine !== undefined)

/** Empty until the player types, so that no amount is suggested. */
const amount = ref<number | ''>('')
const amounts = ref<(number | '')[]>([])
const picks = ref<string[]>([])
watch(() => state.value.limit?.count, (n) => { amounts.value = Array.from({ length: n ?? 0 }, () => ''); picks.value = Array.from({ length: n ?? 0 }, () => '') }, { immediate: true })
const validPicks = computed(() => picks.value.length > 0 && picks.value.every((p) => (state.value.limit?.options ?? []).includes(p)))

const inLimit = (x: unknown) => typeof x === 'number' && Number.isInteger(x) && (state.value.limit?.min === undefined || x >= state.value.limit.min) && (state.value.limit?.max === undefined || x <= state.value.limit.max)
const validAmount = computed(() => inLimit(amount.value))
/** The entries as sent: an empty field is 0 when the phase says so (PhaseText.emptyIsZero). */
const entries = computed(() => amounts.value.map((a) => (a === '' && phaseText.value?.emptyIsZero ? 0 : a)))
const listTotal = computed(() => entries.value.reduce<number>((a, b) => a + (typeof b === 'number' ? b : 0), 0))
/** The game's own reason the entries cannot be sent yet (PhaseText.check), once they fit the limit. */
const listProblem = computed(() => (ctx.value && phaseText.value?.check && entries.value.every(inLimit) ? phaseText.value.check(entries.value as number[], ctx.value) : null))
const validList = computed(() => entries.value.length > 0 && entries.value.every(inLimit) && (state.value.limit?.total === undefined || listTotal.value <= state.value.limit.total) && !listProblem.value)

const REASONS: Record<string, string> = {
  'not yours to decide': 'You do not decide in this phase.',
  'already decided': 'You have already decided this round.',
  'not a whole number': 'Enter whole numbers only.',
  'out of range': 'A number is outside the allowed range.',
  'not an option': 'Choose one of the options.',
  'wrong number of entries': 'Fill in every field.',
  'over the total': 'The numbers add up to more than allowed.',
}
const decide = (value: unknown) => send('decide', { value })
</script>

<template>
  <div v-if="own && ctx && phaseText" class="phase">
    <div class="own">
      <p>Round {{ currentRound }} of {{ totalRounds }}</p>
      <p>You are {{ text.role(own.role) }}</p>
      <p v-if="text.headline">{{ text.headline(own, myRounds) }}</p>
      <p v-else>Balance: <strong>{{ own.balance }}</strong> {{ text.unit }}</p>
    </div>

    <section class="lines">
      <h2>{{ phaseText.title }}</h2>
      <template v-if="!deciding">
        <p>{{ phaseText.waiting(ctx) }}</p>
      </template>
      <template v-else>
        <p v-for="(line, i) in phaseText.lines(ctx)" :key="i">{{ line }}</p>
        <p v-if="decided"><strong>{{ phaseText.decided(state.mine, ctx) }}</strong> Waiting for the others.</p>
        <template v-else-if="state.limit?.kind === 'option'">
          <div class="options">
            <button v-for="o in state.limit.options" :key="o" @click="decide(o)">{{ phaseText.optionLabel ? phaseText.optionLabel(o, ctx) : o }}</button>
          </div>
        </template>
        <template v-else-if="state.limit?.kind === 'integer'">
          <div class="field">
            <label for="amount">{{ phaseText.inputLabel ? phaseText.inputLabel(ctx, 0) : 'Your choice' }} ({{ state.limit.min }} to {{ state.limit.max }})</label>
            <div class="send">
              <input id="amount" v-model.number="amount" type="number" inputmode="numeric" :min="state.limit.min" :max="state.limit.max" step="1" />
              <button class="primary" :disabled="!validAmount" @click="decide(amount)">{{ phaseText.submitLabel ?? 'Submit' }}</button>
            </div>
          </div>
        </template>
        <template v-else-if="state.limit?.kind === 'integers'">
          <div class="list">
            <label v-for="(_, i) in amounts" :key="i">
              {{ phaseText.inputLabel ? phaseText.inputLabel(ctx, i) : `Entry ${i + 1}` }}
              <input v-model.number="amounts[i]" type="number" inputmode="numeric" :min="state.limit.min" :max="state.limit.max" step="1" />
            </label>
          </div>
          <p v-if="listProblem" class="refusal">{{ listProblem }}</p>
          <p v-if="state.limit.total !== undefined" class="muted">Total: {{ listTotal }} of at most {{ state.limit.total }}.</p>
          <div class="send">
            <button class="primary" :disabled="!validList" @click="decide(entries)">{{ phaseText.submitLabel ?? 'Submit' }}</button>
          </div>
        </template>
        <template v-else-if="state.limit?.kind === 'choices'">
          <fieldset v-for="(_, i) in picks" :key="i" class="choice">
            <legend>{{ phaseText.inputLabel ? phaseText.inputLabel(ctx, i) : `Item ${i + 1}` }}</legend>
            <label v-for="o in state.limit.options" :key="o"><input v-model="picks[i]" type="radio" :name="`pick-${i}`" :value="o" /> {{ phaseText.optionLabel ? phaseText.optionLabel(o, ctx) : o }}</label>
          </fieldset>
          <div class="send">
            <button class="primary" :disabled="!validPicks" @click="decide(picks)">{{ phaseText.submitLabel ?? 'Submit' }}</button>
          </div>
        </template>
      </template>
    </section>

    <p v-if="state.refusal" class="refusal" role="alert">{{ REASONS[state.refusal] ?? state.refusal }}</p>
    <p v-if="state.deciders.length > 1" class="muted">{{ state.decided.length }} of {{ state.deciders.length }} have decided.</p>
  </div>
</template>

<style scoped src="../../phase.css"></style>
