<script setup lang="ts">
import { computed, onMounted, watchEffect } from "vue";
import LoginView from "./components/LoginView.vue";
import SidebarNav from "./components/SidebarNav.vue";
import TopBar from "./components/TopBar.vue";
import BottomNav from "./components/BottomNav.vue";
import ProfileModal from "./components/ProfileModal.vue";
import PrismaIcon from "./components/PrismaIcon.vue";
import DashboardView from "./components/DashboardView.vue";
import CollectionView from "./components/CollectionView.vue";
import PipelineView from "./components/PipelineView.vue";
import PotensiKreditView from "./components/PotensiKreditView.vue";
import PantauKolekView from "./components/PantauKolekView.vue";
import SimulasiView from "./components/SimulasiView.vue";
import RuteLapanganView from "./components/RuteLapanganView.vue";
import AiAssistantView from "./components/AiAssistantView.vue";
import AdministrasiView from "./components/AdministrasiView.vue";
import SettingsView from "./components/SettingsView.vue";
import {
  PRISMA_NAV_ITEMS,
  datasetCounts,
  prismaStore,
  syncDatabase
} from "./stores/prismaStore";

const currentModuleMeta = computed(() =>
  PRISMA_NAV_ITEMS.find((item) => item.id === prismaStore.activeModule) || PRISMA_NAV_ITEMS[0]
);

watchEffect(() => {
  document.documentElement.setAttribute("data-theme", prismaStore.isDark ? "dark" : "light");
});

onMounted(() => {
  if (prismaStore.session && !prismaStore.session.isDemo && prismaStore.collectionItems.length === 0) {
    void syncDatabase(false);
  }
});
</script>

<template>
  <LoginView v-if="!prismaStore.session" />

  <div v-else class="app-layout">
    <SidebarNav />

    <div class="app-body">
      <TopBar />

      <main class="main-container">
        <div class="top-status-row">
          <div v-if="prismaStore.activeModule === 'dashboard'" class="greeting">
            <span class="status-dot" :class="prismaStore.syncStatus" />
            <span>Halo, <strong>{{ prismaStore.session.nama }}</strong></span>
          </div>

          <div v-else class="module-heading">
            <span class="mod-icon-badge">
              <PrismaIcon :name="currentModuleMeta.id" :size="16" />
            </span>
            <strong>{{ currentModuleMeta.label }}</strong>
          </div>

          <div class="sync-chip tabular-num">
            <span class="chip-dot" :class="prismaStore.syncStatus" />
            <span v-if="prismaStore.syncStatus === 'syncing'">Menyinkronkan Code.gs...</span>
            <span v-else-if="prismaStore.session.isDemo">Mode Demo</span>
            <span v-else>
              Live: {{ datasetCounts.debitur.toLocaleString("id-ID") }} debitur • {{ prismaStore.lastSyncedAt || "Siap" }}
            </span>
          </div>
        </div>

        <DashboardView v-if="prismaStore.activeModule === 'dashboard'" />
        <CollectionView v-else-if="prismaStore.activeModule === 'collection'" />
        <PotensiKreditView v-else-if="prismaStore.activeModule === 'potensi'" />
        <PantauKolekView v-else-if="prismaStore.activeModule === 'estimasi-npl'" />
        <PipelineView v-else-if="prismaStore.activeModule === 'pipeline'" />
        <SimulasiView v-else-if="prismaStore.activeModule === 'simulasi'" mode="simulasi" />
        <SimulasiView v-else-if="prismaStore.activeModule === 'restrukturisasi'" mode="restrukturisasi" />
        <RuteLapanganView v-else-if="prismaStore.activeModule === 'rute'" />
        <AiAssistantView v-else-if="prismaStore.activeModule === 'ai'" />
        <AdministrasiView v-else-if="prismaStore.activeModule === 'administrasi'" />
        <SettingsView v-else />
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
  max-width: 1320px;
  margin: 0 auto;
  padding: 16px 16px calc(88px + var(--safe-bottom));
}

@media (min-width: 992px) {
  .main-container {
    padding: 20px 26px 36px;
  }
}

.top-status-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 16px;
}

.greeting {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
}

.module-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 17px;
  letter-spacing: -0.02em;
}

.mod-icon-badge {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-soft);
}

.status-dot,
.chip-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #22c55e;
  flex-shrink: 0;
}

.status-dot.syncing,
.chip-dot.syncing {
  background: #f59e0b;
}

.status-dot.error,
.chip-dot.error {
  background: #ef4444;
}

.sync-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px;
  border-radius: 999px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  font-size: 11.5px;
  color: var(--text-secondary);
  box-shadow: var(--shadow-soft);
}
</style>
