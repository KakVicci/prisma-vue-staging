<script setup lang="ts">
import { onMounted, watchEffect } from "vue";
import LoginView from "./components/LoginView.vue";
import SidebarNav from "./components/SidebarNav.vue";
import TopBar from "./components/TopBar.vue";
import BottomNav from "./components/BottomNav.vue";
import ProfileModal from "./components/ProfileModal.vue";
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
  datasetCounts,
  prismaStore,
  syncDatabase
} from "./stores/prismaStore";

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
