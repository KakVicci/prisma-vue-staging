<script setup lang="ts">
import type { KolektibilitasRow } from "../types/prisma";

defineProps<{
  nplGross: number;
  rows: KolektibilitasRow[];
}>();
</script>

<template>
  <section class="npl-card">
    <div class="npl-header">
      <h2>Rasio NPL (%)</h2>
      <span class="npl-pill tabular-num">NPL Gross: {{ nplGross.toFixed(2) }}%</span>
    </div>

    <ul class="kol-list">
      <li v-for="row in rows" :key="row.kode" class="kol-item">
        <!-- Baris 1: Label lengkap (termasuk "Dalam Perhatian Khusus") + Persentase -->
        <div class="kol-row-top">
          <span class="kol-name">
            <span class="kol-dot" :style="{ background: row.warnaDot }" />
            {{ row.label }}
          </span>
          <strong class="kol-pct tabular-num">{{ row.persen.toFixed(2) }}%</strong>
        </div>

        <!-- Baris 2: Nominal + Delta -->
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
  margin-bottom: 14px;
}

.npl-header h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.npl-pill {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 12px;
  font-weight: 700;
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
