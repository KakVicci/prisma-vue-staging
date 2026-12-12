<script setup lang="ts">
import { computed, ref } from "vue";
import { liveDashboardData, prismaStore } from "../stores/prismaStore";
import { formatRpRingkas } from "../utils/collectionParser";

const filterMode = ref<"all" | "h0" | "h3" | "janji">("all");

const jtFiltered = computed(() => {
  const list = liveDashboardData.value.jatuhTempoList;
  if (filterMode.value === "h0") return list.filter((x) => x.diffDays === 0);
  if (filterMode.value === "h3") return list.filter((x) => x.diffDays > 0);
  if (filterMode.value === "janji") return [];
  return list.slice(0, 20);
});

const janjiList = computed(() => {
  if (filterMode.value === "h0" || filterMode.value === "h3") return [];
  return prismaStore.janjiItems.slice(0, 20);
});
</script>

<template>
  <section class="cal-card">
    <div class="cal-header">
      <h2>Kalender &amp; Task Penagihan</h2>
      <div class="filter-pills">
        <button type="button" class="pill" :class="{ active: filterMode === 'all' }" @click="filterMode = 'all'">
          Semua
        </button>
        <button type="button" class="pill" :class="{ active: filterMode === 'h0' }" @click="filterMode = 'h0'">
          H-0 ({{ liveDashboardData.countH0 }})
        </button>
        <button type="button" class="pill" :class="{ active: filterMode === 'h3' }" @click="filterMode = 'h3'">
          H+1..3 ({{ liveDashboardData.countH3 }})
        </button>
        <button type="button" class="pill" :class="{ active: filterMode === 'janji' }" @click="filterMode = 'janji'">
          Janji ({{ prismaStore.janjiItems.length }})
        </button>
      </div>
    </div>

    <div v-if="jtFiltered.length === 0 && janjiList.length === 0" class="empty-state">
      Tidak ada jatuh tempo H-0/H+3 atau jadwal janji bayar untuk filter saat ini.
    </div>

    <ul v-else class="task-list">
      <li v-for="item in jtFiltered" :key="`jt-${item.norek}`" class="task-item">
        <div class="task-top">
          <strong>{{ item.nama }}</strong>
          <span class="tag" :class="item.diffDays === 0 ? 'urgent' : 'soon'">
            {{ item.diffDays === 0 ? "JT Hari Ini" : `H+${item.diffDays}` }}
          </span>
        </div>
        <div class="task-sub tabular-num">
          <span>{{ item.norek }} • {{ item.kecamatan }}</span>
          <strong>{{ formatRpRingkas(item.baki) }}</strong>
        </div>
      </li>

      <li v-for="(j, idx) in janjiList" :key="`janji-${idx}`" class="task-item">
        <div class="task-top">
          <strong>{{ String(j.nama || j.debitur || j.judul || "Janji Bayar") }}</strong>
          <span class="tag janji">Janji</span>
        </div>
        <div class="task-sub">
          <span>{{ String(j.tanggal || j.tglJanji || j.waktu || "Terjadwal") }}</span>
          <span>{{ String(j.catatan || j.keterangan || "") }}</span>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.cal-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 18px;
  padding: 18px;
  box-shadow: var(--shadow-soft);
}

.cal-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}

.cal-header h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pill {
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.pill.active {
  background: var(--text-primary);
  color: var(--bg-page);
}

.empty-state {
  padding: 24px 12px;
  text-align: center;
  font-size: 13px;
  color: var(--text-secondary);
}

.task-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-item {
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
}

.task-top,
.task-sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.task-top strong {
  font-size: 13.5px;
}

.task-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-secondary);
}

.tag {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
}

.tag.urgent {
  background: rgba(239, 68, 68, 0.16);
  color: #ef4444;
}

.tag.soon {
  background: rgba(245, 158, 11, 0.16);
  color: #f59e0b;
}

.tag.janji {
  background: rgba(59, 130, 246, 0.16);
  color: #3b82f6;
}
</style>
