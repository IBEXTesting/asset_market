<script setup lang="ts">
/** A plain line chart over the rounds (GameText.charts). Left out below 600 px: its numbers are in the tables too. */
import { computed } from 'vue'
import type { Chart } from './types'

const props = defineProps<{ chart: Chart }>()
const W = 560, H = 220, L = 48, R = 12, T = 12, B = 28
const COLORS = ['#1f4e79', '#6b7280', '#9a3412', '#166534']

const values = computed(() => props.chart.series.flatMap((s) => s.values).filter((v): v is number => typeof v === 'number'))
const top = computed(() => {
  const m = Math.max(1, ...values.value)
  const step = 10 ** Math.floor(Math.log10(m))
  return Math.ceil(m / step) * step
})
const bottom = computed(() => Math.min(0, ...values.value))
const x = (i: number) => L + (props.chart.x.length > 1 ? (i * (W - L - R)) / (props.chart.x.length - 1) : (W - L - R) / 2)
const y = (v: number) => T + ((top.value - v) * (H - T - B)) / (top.value - bottom.value || 1)
const ticks = computed(() => [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(bottom.value + f * (top.value - bottom.value))))
/** Each series as path segments; a missing value (null) breaks the line. */
const paths = computed(() =>
  props.chart.series.map((s) => {
    let d = '', open = false
    s.values.forEach((v, i) => {
      if (typeof v !== 'number') { open = false; return }
      d += `${open ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `
      open = true
    })
    return d
  }),
)
const points = computed(() => props.chart.series.map((s) => s.values.map((v, i) => (typeof v === 'number' ? { cx: x(i), cy: y(v) } : null)).filter((p) => p !== null)))
</script>

<template>
  <figure class="chart">
    <figcaption>{{ chart.title }}</figcaption>
    <svg :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="chart.title">
      <g v-for="t in ticks" :key="t">
        <line :x1="L" :x2="W - R" :y1="y(t)" :y2="y(t)" stroke="#e5e7eb" />
        <text :x="L - 6" :y="y(t) + 4" text-anchor="end">{{ t }}</text>
      </g>
      <text v-for="(r, i) in chart.x" :key="`x${r}`" :x="x(i)" :y="H - 8" text-anchor="middle">{{ r }}</text>
      <g v-for="(s, k) in chart.series" :key="s.label">
        <path :d="paths[k]" fill="none" :stroke="COLORS[k % COLORS.length]" stroke-width="2" :stroke-dasharray="s.dashed ? '6 4' : undefined" />
        <circle v-for="(p, j) in points[k]" :key="j" :cx="p!.cx" :cy="p!.cy" r="3" :fill="COLORS[k % COLORS.length]" />
      </g>
    </svg>
    <ul class="legend">
      <li v-for="(s, k) in chart.series" :key="s.label">
        <svg width="24" height="10" aria-hidden="true"><line x1="0" x2="24" y1="5" y2="5" :stroke="COLORS[k % COLORS.length]" stroke-width="2" :stroke-dasharray="s.dashed ? '6 4' : undefined" /></svg>
        {{ s.label }}
      </li>
    </ul>
  </figure>
</template>

<style scoped>
.chart { margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
figcaption { font-weight: 600; }
svg { width: 100%; height: auto; }
svg text { font-size: 14px; fill: #4b5563; }
.legend { display: flex; flex-wrap: wrap; gap: 0.5rem 1.25rem; margin: 0; padding: 0; list-style: none; font-size: 0.875rem; }
.legend li { display: flex; align-items: center; gap: 0.375rem; }
@media (max-width: 599px) { .chart { display: none; } }
</style>
