<script setup lang="ts">
import { computed } from "vue";
import type { KolektibilitasRow } from "../types/prisma";

const props = defineProps<{
  nplGross: number;
  rrVal: number;
  larVal: number;
  rows: KolektibilitasRow[];
}>();

const healthStatus = computed(() => {
  if (props.nplGross <= 3) return { label: "Zona Sehat", cls: "good" };
  if (props.nplGross <= 5) return { label: "Waspada (<5%)", cls: "warn" };
  return { label: "Di Atas 5%", cls: "danger" };
});

const ringData = computed(() => {
  const lancar = props.rows[0]?.persen || 0;
  const dpk = props.rows[1]?.persen || 0;
  const npl = props.nplGross || 0;
  const ring = (r: number, pct: number, color: string) => {
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, pct));
    return {
      r,
      c,
      offset: c * (1 - clamped / 100),
      color
    };
  };
  return [
    ring(52, lancar, "#4ade80"),
    ring(40, dpk, "#facc15"),
    ring(28, Math.min(100, npl * 5), "#f87171")
  ];
});
</script>

<template>
  <section class="npl-card">
    <div class="npl-header">
      <h2>Rasio NPL (%)</h2>
      <span class="health-pill" :class="healthStatus.cls">{{ healthStatus.label }}</span>
    </div>

    <div class="npl-body">
      <div class="ring-col">
        <svg class="ring-svg" viewBox="0 0 130 130" aria-label="Grafik cincin kolektibilitas">
          <g transform="rotate(-90 65 65)">
            <template v-for="item in ringData" :key="item.r">
              <circle
                cx="65"
                cy="65"
                :r="item.r"
                fill="none"
                stroke="var(--bg-surface-soft)"
                stroke-width="8"
              />
              <circle
                cx="65"
                cy="65"
                :r="item.r"
                fill="none"
                :stroke="item.color"
                stroke-width="8"
                stroke-linecap="round"
                :stroke-dasharray="item.c"
                :stroke-dashoffset="item.offset"
              />
            </template>
          </g>
        </svg>

        <div class="ring-pills">
          <div class="ring-pill tabular-num">
            <span>RR: <strong>{{ rrVal.toFixed(2) }}%</strong></span>
            <span>•</span>
            <span>LAR: <strong>{{ larVal.toFixed(2) }}%</strong></span>
          </div>
          <div class="ring-pill npl-gross tabular-num">
            <span>NPL GROSS:</span>
            <strong>{{ nplGross.toFixed(2) }}%</strong>
          </div>
        </div>
      </div>

      <ul class="kol-list">
        <li v-for="row in rows" :key="row.kode" class="kol-item">
          <div class="kol-row-top">
            <span class="kol-name">
              <span class="kol-dot" :style="{ background: row.warnaDot }" />
              {{ row.label }}
            </span>
            <strong class="kol-pct tabular-num">{{ row.persen.toFixed(2) }}%</strong>
          </div>

          <div class="kol-row-sub">
            <span class="kol-nom tabular-num">{{ row.nominal }}</span>
            <span class="kol-delta tabular-num" :class="row.arahDelta">{{ row.delta }}</span>
          </div>

          <div class="kol-bar-track">
            <div
              class="kol-bar-fill"
              :style="{ width: `${Math.min(100, row.persen)}%`, background: row.warnaDot }"
            />
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.npl-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 20px;
  padding: 18px;
}

.npl-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 16px;
}

.npl-header h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.health-pill {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
}

.health-pill.good {
  background: rgba(34, 197, 94, 0.14);
  color: #22c55e;
}

.health-pill.warn {
  background: rgba(245, 158, 11, 0.15);
  color: #f59e0b;
}

.health-pill.danger {
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
}

.npl-body {
  display: grid;
  grid-template-columns: 1fr;
  gap: 18px;
  align-items: center;
}

@media (min-width: 640px) {
  .npl-body {
    grid-template-columns: 200px minmax(0, 1fr);
    gap: 22px;
  }
}

.ring-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.ring-svg {
  width: 146px;
  height: 146px;
}

.ring-pills {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ring-pill {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  font-size: 11.5px;
  color: var(--text-secondary);
}

.ring-pill strong {
  color: var(--text-primary);
}

.kol-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.kol-row-top,
.kol-row-sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.kol-name {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
}

.kol-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}

.kol-pct {
  font-size: 13px;
}

.kol-row-sub {
  margin-top: 2px;
  margin-bottom: 5px;
  padding-left: 15px;
  font-size: 11.5px;
  color: var(--text-secondary);
}

.kol-delta.down {
  color: #16a34a;
}

.kol-delta.up {
  color: #dc2626;
}

.kol-bar-track {
  height: 4px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  overflow: hidden;
}

.kol-bar-fill {
  height: 100%;
  border-radius: 999px;
}
</style>
