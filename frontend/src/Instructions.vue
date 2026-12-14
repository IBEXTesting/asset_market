<script setup lang="ts">
/**
 * The game's instructions, as the introduction shows them in period 1. IBEX
 * shows this component in the (i) panel at any point of the game (game.ts:
 * `instructions`).
 */
import { computed } from 'vue'
import { own, playerCount, primitive, totalRounds } from './own'
import { text } from './text'

const lines = computed(() => (own.value ? text.instructions({ rounds: totalRounds.value, primitive: primitive.value, role: own.value.role, players: playerCount.value, own: own.value }) : []))
</script>

<template>
  <div class="instructions">
    <p v-for="(line, i) in lines" :key="i">{{ line }}</p>
  </div>
</template>

<style scoped>
.instructions { display: flex; flex-direction: column; gap: 0.75rem; font-size: 1rem; }
.instructions p { margin: 0; overflow-wrap: anywhere; }
</style>
