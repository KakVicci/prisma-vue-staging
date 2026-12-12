<script setup lang="ts">
import { computed } from "vue";
import { liveDashboardData } from "../stores/prismaStore";
import { formatRpRingkas } from "../utils/collectionParser";

const maxBaki = computed(() =>
  Math.max(1, ...liveDashboardData.value.wilayahStats.map((w) => w.baki))
);
</script>

<template>
  <section class="wilayah-card">
    <div class="wilayah-head">
      <h2>Sebaran Portofolio per Wilayah (Kecamatan)</h2>
      <span class="wilayah-sub">Top {{ liveDashboardData.wilayahStats.length }} Kecamatan</span>
    </div>

    <div v-if="liveDashboardData.wilayahStats.length === 0" class="empty-state">
      Belum ada data sebaran wilayah untuk cabang terpilih.
    </div>

    <ul v-else class="wilayah-list">
      <li v-for="w in liveDashboardData.wilayahStats" :key="w.kecamatan" class="wilayah-item">
        <div class="w-top">
          <strong>{{ w.kecamatan }}</strong>
          <span class="npl-tag tabular-num" :class="{ high: w.nplPct > 5 }">
            NPL {{ w.nplPct.toFixed(2) }}%
          </span>
        </div>

        <div class="w-sub tabular-num">
          <span>{{ w.debitur.toLocaleString("id-ID") }} Debitur</span>
          <strong>{{ formatRpRingkas(w.baki) }}</strong>
        </div>

        <div class="w-bar-track">
          <div class="w-bar-fill" :style="{ width: `${Math.max(4, (w.baki / maxBaki) * 100)}%` }" />
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.wilayah-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 18px;
  padding: 18px;
  box-shadow: var(--shadow-soft);
}

.wilayah-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
}

.wilayah-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.wilayah-sub {
  font-size: 12px;
  color: var(--text-secondary);
}

.empty-state {
  padding: 24px 12px;
  text-align: center;
  font-size: 13px;
  color: var(--text-secondary);
}

.wilayah-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.w-top,
.w-sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.w-top strong {
  font-size: 13.5px;
}

.w-sub {
  margin: 3px 0 6px;
  font-size: 12px;
  color: var(--text-secondary);
}

.npl-tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11px;
  font-weight: 700;
}

.npl-tag.high {
  background: rgba(239, 68, 68, 0.16);
  color: #ef4444;
}

.w-bar-track {
  height: 5px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  overflow: hidden;
}

.w-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--text-primary);
}
</style>
