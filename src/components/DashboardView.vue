<script setup lang="ts">
import { ref } from "vue";
import HeroCarousel from "./HeroCarousel.vue";
import NplCard from "./NplCard.vue";
import DashboardCalendarTab from "./DashboardCalendarTab.vue";
import DashboardWilayahTab from "./DashboardWilayahTab.vue";
import { liveDashboardData, prismaStore, setActiveModule } from "../stores/prismaStore";

const activeTab = ref<"npl" | "cal" | "wilayah">("npl");
</script>

<template>
  <div class="dash-wrap">
    <!-- Morning Briefing Strip (interaktif, selaras PRISMA V264) -->
    <div class="briefing-bar tabular-num">
      <button type="button" class="brief-chip" @click="activeTab = 'cal'">
        <span class="dot urgent" />
        <span>JT Hari Ini</span>
        <strong>{{ liveDashboardData.countH0 }}</strong>
      </button>

      <button type="button" class="brief-chip" @click="activeTab = 'cal'">
        <span class="dot warn" />
        <span>JT H+1..3</span>
        <strong>{{ liveDashboardData.countH3 }}</strong>
      </button>

      <button type="button" class="brief-chip" @click="setActiveModule('estimasi-npl')">
        <span class="dot danger" />
        <span>Downgrade</span>
        <strong>{{ liveDashboardData.downgradeCount }}</strong>
      </button>

      <button type="button" class="brief-chip" @click="activeTab = 'cal'">
        <span class="dot info" />
        <span>Janji Bayar</span>
        <strong>{{ prismaStore.janjiItems.length }}</strong>
      </button>

      <span class="mode-tag">{{ liveDashboardData.isLive ? "Live Sheets" : "Mode Demo" }}</span>
    </div>

    <HeroCarousel :items="liveDashboardData.heroMetrics" />

    <!-- 3-Tab Switcher Editorial V264 -->
    <div class="dash-tabs" role="tablist" aria-label="Panel Dashboard">
      <button
        type="button"
        role="tab"
        class="dash-tab"
        :class="{ active: activeTab === 'npl' }"
        :aria-selected="activeTab === 'npl'"
        @click="activeTab = 'npl'"
      >
        Kualitas &amp; NPL
      </button>
      <button
        type="button"
        role="tab"
        class="dash-tab"
        :class="{ active: activeTab === 'cal' }"
        :aria-selected="activeTab === 'cal'"
        @click="activeTab = 'cal'"
      >
        Kalender &amp; Task
      </button>
      <button
        type="button"
        role="tab"
        class="dash-tab"
        :class="{ active: activeTab === 'wilayah' }"
        :aria-selected="activeTab === 'wilayah'"
        @click="activeTab = 'wilayah'"
      >
        Peta Wilayah
      </button>
    </div>

    <NplCard
      v-if="activeTab === 'npl'"
      :npl-gross="liveDashboardData.nplGross"
      :rr-val="liveDashboardData.rrVal"
      :lar-val="liveDashboardData.larVal"
      :rows="liveDashboardData.kolRows"
    />
    <DashboardCalendarTab v-else-if="activeTab === 'cal'" />
    <DashboardWilayahTab v-else />
  </div>
</template>

<style scoped>
.briefing-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 14px;
  border-radius: 16px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-soft);
}

.brief-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.brief-chip strong {
  color: var(--text-primary);
  font-weight: 700;
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
}

.dot.urgent {
  background: #ef4444;
}

.dot.warn {
  background: #f59e0b;
}

.dot.danger {
  background: #f97316;
}

.dot.info {
  background: #3b82f6;
}

.mode-tag {
  margin-left: auto;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11px;
  font-weight: 700;
  color: var(--text-primary);
}

.dash-tabs {
  display: flex;
  gap: 5px;
  padding: 5px;
  margin-bottom: 14px;
  border-radius: 999px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-soft);
  overflow-x: auto;
  scrollbar-width: none;
}

.dash-tabs::-webkit-scrollbar {
  display: none;
}

.dash-tab {
  flex: 1 0 auto;
  height: 36px;
  padding: 0 16px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background var(--ease-editorial), color var(--ease-editorial);
}

.dash-tab.active {
  background: var(--text-primary);
  color: var(--bg-page);
}
</style>
