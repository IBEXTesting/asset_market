<script setup lang="ts">
import { computed } from 'vue'
import { IntroductionPhase as ReadyButton, currentRound, gameOver } from '@ibex-tudelft/ibex-std/client'
import { signed } from '../../kit/types'
import LineChart from '../../kit/LineChart.vue'
import { myRounds, own, primitive, totalRounds } from '../../own'
import { text } from '../../text'

/** This round, as settled for this player. */
const mine = computed(() => myRounds.value.find((r) => r.round === currentRound.value))
const ctx = computed(() => (mine.value && own.value ? { ...mine.value, rounds: totalRounds.value, primitive: primitive.value, role: own.value.role, last: currentRound.value === totalRounds.value } : undefined))
const lines = computed(() => (ctx.value ? text.results(ctx.value) : []))
/** The game's optional tables and charts (GameText.tables, GameText.charts). */
const tables = computed(() => (ctx.value && text.tables ? text.tables(ctx.value, myRounds.value) : []))
const charts = computed(() => (ctx.value && text.charts && myRounds.value.length > 1 ? text.charts(myRounds.value, ctx.value) : []))
</script>

<template>
  <div v-if="mine" class="phase">
    <div class="own">
      <p>Round {{ currentRound }} of {{ totalRounds }}</p>
      <p v-if="text.headline && own">{{ text.headline(own, myRounds) }}</p>
      <p v-else>Balance: <strong>{{ mine.mine.balance }}</strong> {{ text.unit }}</p>
    </div>

    <section class="lines">
      <h2>Results</h2>
      <p v-for="(line, i) in lines" :key="i">{{ line }}</p>
      <template v-if="!text.hidePayoff">
        <p>Your payoff this round: <strong>{{ signed(mine.mine.payoff) }}</strong> {{ text.unit }}.</p>
        <p v-if="currentRound === totalRounds" class="total">Your total earnings: <strong>{{ mine.mine.balance }}</strong> {{ text.unit }}.</p>
      </template>
    </section>

    <section v-for="t in tables" :key="t.title">
      <h2>{{ t.title }}</h2>
      <div class="scroll">
        <table>
          <thead>
            <tr><th v-for="c in t.columns" :key="c">{{ c }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in t.rows" :key="i"><td v-for="(v, j) in row" :key="j">{{ v }}</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="myRounds.length > 1">
      <h2>Your rounds</h2>
      <div class="scroll">
        <table>
          <thead>
            <tr><th>Round</th><th v-for="c in text.history" :key="c.label">{{ c.label }}</th><template v-if="!text.hidePayoff"><th>Payoff</th><th>Balance</th></template></tr>
          </thead>
          <tbody>
            <tr v-for="r in myRounds" :key="r.round">
              <td>{{ r.round }}</td>
              <td v-for="c in text.history" :key="c.label">{{ c.value(r) }}</td>
              <template v-if="!text.hidePayoff">
                <td>{{ signed(r.mine.payoff) }}</td>
                <td>{{ r.mine.balance }}</td>
              </template>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <LineChart v-for="c in charts" :key="c.title" :chart="c" />

    <ReadyButton v-if="!gameOver" class="ready" />
  </div>
</template>

<style scoped src="../../phase.css"></style>
