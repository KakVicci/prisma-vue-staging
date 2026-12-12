<script setup lang="ts">
import { computed } from "vue";
import {
  datasetCounts,
  PRISMA_NAV_ITEMS,
  prismaStore,
  syncDatabase
} from "../stores/prismaStore";

const currentItem = computed(
  () => PRISMA_NAV_ITEMS.find((i) => i.id === prismaStore.activeModule) || PRISMA_NAV_ITEMS[0]
);
</script>

<template>
  <section class="placeholder-card">
    <div class="eyebrow">ANTREAN MIGRASI • FASE {{ currentItem.fase }}</div>
    <h2>{{ currentItem.icon }} {{ currentItem.label }}</h2>
    <p class="desc">
      Fondasi autentikasi dan data live dari <code>Code.gs</code> sudah siap di store Vue.
      Tampilan penuh modul ini akan dimigrasikan pada <strong>Fase {{ currentItem.fase }}</strong>.
    </p>

    <div class="live-strip">
      <span>Debitur dimuat: <strong class="tabular-num">{{ datasetCounts.debitur }}</strong></span>
      <span>Pipeline: <strong class="tabular-num">{{ datasetCounts.pipeline }}</strong></span>
      <span>Janji: <strong class="tabular-num">{{ datasetCounts.janji }}</strong></span>
      <span>Log Tagih: <strong class="tabular-num">{{ datasetCounts.logTagih }}</strong></span>
    </div>

    <button
      type="button"
      class="btn-refresh"
      :disabled="prismaStore.syncStatus === 'syncing'"
      @click="syncDatabase(true)"
    >
      {{ prismaStore.syncStatus === "syncing" ? "Menyinkronkan..." : "Uji Sync Ulang ke Code.gs" }}
    </button>
  </section>
</template>

<style scoped>
.placeholder-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 20px;
  padding: 24px;
}

.eyebrow {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

h2 {
  margin: 0 0 8px;
  font-size: 20px;
}

.desc {
  margin: 0 0 16px;
  font-size: 13.5px;
  line-height: 1.55;
  color: var(--text-secondary);
}

.live-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  font-size: 12.5px;
  margin-bottom: 16px;
}

.btn-refresh {
  height: 40px;
  padding: 0 16px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface-soft);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
</style>
