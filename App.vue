<script setup lang="ts">
import { onMounted, watchEffect } from "vue";
import LoginView from "./components/LoginView.vue";
import SidebarNav from "./components/SidebarNav.vue";
import TopBar from "./components/TopBar.vue";
import BottomNav from "./components/BottomNav.vue";
import ProfileModal from "./components/ProfileModal.vue";
import HeroCarousel from "./components/HeroCarousel.vue";
import NplCard from "./components/NplCard.vue";
import ModulePlaceholder from "./components/ModulePlaceholder.vue";
import {
  datasetCounts,
  prismaStore,
  syncDatabase
} from "./stores/prismaStore";
import type { HeroMetric, KolektibilitasRow } from "./types/prisma";

watchEffect(() => {
  document.documentElement.setAttribute("data-theme", prismaStore.isDark ? "dark" : "light");
});

onMounted(() => {
  if (prismaStore.session && !prismaStore.session.isDemo && prismaStore.collectionRows.length === 0) {
    void syncDatabase(false);
  }
});

// Data pratinjau Dashboard (akan dihubungkan 100% ke prismaStore.execDash pada Fase 2)
const heroMetrics: HeroMetric[] = [
  {
    id: "baki-debet",
    label: "Total Baki Debet",
    nilaiUtama: "Rp 10.555.772.979",
    vsBlnLalu: "-3,30% (-Rp 359,9 Jt)",
    vsThnLalu: "-2,05% (-Rp 220,4 Jt)",
    realisasiBruto: "Rp 29.895.000",
    realisasiNetto: "-Rp 27.547.260",
    targetLabel: "Target RBB: Rp 12,42 M",
    targetPct: 85.0
  },
  {
    id: "kualitas-kredit",
    label: "Rasio Kesehatan Portofolio",
    nilaiUtama: "RR 88,14%",
    vsBlnLalu: "+0,12%",
    vsThnLalu: "+1,05%",
    realisasiBruto: "LAR 24,37%",
    realisasiNetto: "NPL 2,12%",
    targetLabel: "Batas NPL Sehat: ≤ 5,0%",
    targetPct: 42.4
  }
];

const nplRows: KolektibilitasRow[] = [
  { kode: "1", label: "Lancar", nominal: "Rp 9,30 M", persen: 88.14, delta: "↓ 0,03%", warnaDot: "#4ade80", arahDelta: "down" },
  { kode: "2", label: "Dalam Perhatian Khusus", nominal: "Rp 1,03 M", persen: 9.74, delta: "↓ 0,05%", warnaDot: "#facc15", arahDelta: "down" },
  { kode: "3", label: "Kurang Lancar", nominal: "Rp 0", persen: 0.0, delta: "= 0,00%", warnaDot: "#fb923c", arahDelta: "flat" },
  { kode: "4", label: "Diragukan", nominal: "Rp 119,2 Jt", persen: 1.13, delta: "↑ 0,04%", warnaDot: "#f87171", arahDelta: "up" },
  { kode: "5", label: "Macet", nominal: "Rp 104,2 Jt", persen: 0.99, delta: "↑ 0,03%", warnaDot: "#ef4444", arahDelta: "up" }
];
</script>

<template>
  <LoginView v-if="!prismaStore.session" />

  <div v-else class="app-layout">
    <SidebarNav />

    <div class="app-body">
      <TopBar />

      <main class="main-container">
        <div class="top-status-row">
          <div class="greeting">
            <span class="status-dot" :class="prismaStore.syncStatus" />
            <span>Halo, <strong>{{ prismaStore.session.nama }}</strong></span>
          </div>

          <div class="sync-chip tabular-num">
            <span v-if="prismaStore.syncStatus === 'syncing'">Menyinkronkan Code.gs...</span>
            <span v-else-if="prismaStore.session.isDemo">Mode Demo</span>
            <span v-else>
              Live: {{ datasetCounts.debitur }} debitur • {{ prismaStore.lastSyncedAt || "Siap" }}
            </span>
          </div>
        </div>

        <template v-if="prismaStore.activeModule === 'dashboard'">
          <HeroCarousel :items="heroMetrics" />
          <NplCard :npl-gross="2.12" :rows="nplRows" />
        </template>

        <ModulePlaceholder v-else />
      </main>
    </div>

    <BottomNav />
    <ProfileModal />
  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100dvh;
  display: flex;
}

.app-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.main-container {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 16px 16px calc(88px + var(--safe-bottom));
}

@media (min-width: 992px) {
  .main-container {
    padding: 20px 24px 32px;
  }
}

.top-status-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
}

.greeting {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15.5px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #22c55e;
}

.status-dot.syncing {
  background: #f59e0b;
}

.status-dot.error {
  background: #ef4444;
}

.sync-chip {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  font-size: 11.5px;
  color: var(--text-secondary);
}
</style>
