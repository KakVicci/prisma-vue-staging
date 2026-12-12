<script setup lang="ts">
import { ref } from "vue";
import HeroCarousel from "./HeroCarousel.vue";
import NplCard from "./NplCard.vue";
import DashboardCalendarTab from "./DashboardCalendarTab.vue";
import DashboardWilayahTab from "./DashboardWilayahTab.vue";
import { liveDashboardData } from "../stores/prismaStore";

const activeTab = ref<"npl" | "cal" | "wilayah">("npl");
</script>

<template>
  <div class="dash-wrap">
    <!-- Morning Briefing Strip (Live) -->
    <div class="briefing-strip tabular-num">
      <span><strong>H-0:</strong> {{ liveDashboardData.countH0 }} rek</span>
      <span><strong>H+1..3:</strong> {{ liveDashboardData.countH3 }} rek</span>
      <span><strong>Downgrade:</strong> {{ liveDashboardData.downgradeCount }} rek</span>
      <span class="mode-tag">{{ liveDashboardData.isLive ? "Live Sheets" : "Mode Demo" }}</span>
    </div>

    <HeroCarousel :items="liveDashboardData.heroMetrics" />

    <!-- 3-Tab Switcher persis PRISMA -->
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
.briefing-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  padding: 10px 14px;
  margin-bottom: 14px;
  border-radius: 14px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  font-size: 12px;
  color: var(--text-secondary);
}

.briefing-strip strong {
  color: var(--text-primary);
}

.mode-tag {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-primary);
}

.dash-tabs {
  display: flex;
  gap: 6px;
  padding: 5px;
  margin-bottom: 14px;
  border-radius: 999px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  overflow-x: auto;
  scrollbar-width: none;
}

.dash-tabs::-webkit-scrollbar {
  display: none;
}

.dash-tab {
  flex: 1 0 auto;
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.dash-tab.active {
  background: var(--text-primary);
  color: var(--bg-page);
}
</style>
