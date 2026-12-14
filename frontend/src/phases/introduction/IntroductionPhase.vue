<script setup lang="ts">
import { computed } from 'vue'
import { IntroductionPhase as ReadyButton, currentRound } from '@ibex-tudelft/ibex-std/client'
import { myRounds, own, playerCount, primitive, totalRounds } from '../../own'
import { text } from '../../text'

const lines = computed(() => (own.value ? text.instructions({ rounds: totalRounds.value, primitive: primitive.value, role: own.value.role, players: playerCount.value, own: own.value }) : []))
</script>

<template>
  <div class="phase">
    <div v-if="own" class="own">
      <p>Round {{ currentRound }} of {{ totalRounds }}</p>
      <p>You are {{ text.role(own.role) }}</p>
      <p v-if="text.headline">{{ text.headline(own, myRounds) }}</p>
      <p v-else>Balance: <strong>{{ own.balance }}</strong> {{ text.unit }}</p>
    </div>
    <section v-if="currentRound <= 1" class="lines">
      <h2>Instructions</h2>
      <p v-for="(line, i) in lines" :key="i">{{ line }}</p>
    </section>
    <p v-else class="muted">The rules are the same as in round 1.</p>
    <ReadyButton class="ready" />
  </div>
</template>

<style scoped src="../../phase.css"></style>
