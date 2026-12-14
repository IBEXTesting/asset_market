<script setup lang="ts">
/**
 * Period 1: the instructions and the ready button. Later periods: no
 * screen to click through; this player is ready at once, and the period's
 * trading starts as soon as everyone is (the instructions stay available
 * under the (i) button).
 */
import { watch } from 'vue'
import { IntroductionPhase as ReadyButton, currentRound, gamePaused, phaseSnapshot, playerNumber, send } from '@ibex-tudelft/ibex-std/client'
import Instructions from '../../Instructions.vue'
import { myRounds, own, totalRounds } from '../../own'
import { text } from '../../text'

const alreadyReady = () => {
  const entry = phaseSnapshot.value.find((e) => e.key.type === 'standard:ready')
  return ((entry?.value.state as { readyPlayers?: number[] } | undefined)?.readyPlayers ?? []).includes(playerNumber.value ?? -1)
}
// Sent again once an administrator's pause ends: a ready sent while paused is refused.
watch([currentRound, gamePaused], ([round, paused]) => {
  if (round > 1 && !paused && !alreadyReady()) send('standard:ready', 'ready')
}, { immediate: true })
</script>

<template>
  <div class="phase">
    <div v-if="own" class="own">
      <p>Round {{ currentRound }} of {{ totalRounds }}</p>
      <p>You are {{ text.role(own.role) }}</p>
      <p v-if="text.headline">{{ text.headline(own, myRounds) }}</p>
      <p v-else>Balance: <strong>{{ own.balance }}</strong> {{ text.unit }}</p>
    </div>
    <template v-if="currentRound <= 1">
      <section class="lines">
        <h2>Instructions</h2>
        <Instructions />
        <p class="muted">You can read these instructions again at any time with the (i) button at the top of the screen.</p>
      </section>
      <ReadyButton class="ready" />
    </template>
    <p v-else class="muted">Period {{ currentRound }} is starting.</p>
  </div>
</template>

<style scoped src="../../phase.css"></style>
