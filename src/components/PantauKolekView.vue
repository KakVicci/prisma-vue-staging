<script setup lang="ts">
import { computed, ref } from "vue";
import KpiSwipeStrip, { type KpiSwipeItem } from "./KpiSwipeStrip.vue";
import DebiturDetailModal from "./DebiturDetailModal.vue";
import { prismaStore } from "../stores/prismaStore";
import {
  cocokCabangAktif,
  formatRpRingkas,
  type DebiturRecord
} from "../utils/collectionParser";

const filterRisk = ref<"ALL" | "L3" | "DOWNGRADE" | "DPK_TUNGGAK" | "NPL">("ALL");
const selected = ref<DebiturRecord | null>(null);

const skorKol: Record<string, number> = {
  "1": 1, L0: 1, L1: 1.5, "2": 2, L2: 2, L3: 2.5, "3": 3, "4": 4, "5": 5
};

const watchItems = computed(() => {
  const fCab = prismaStore.selectedCabang || "ALL";
  return prismaStore.collectionItems
    .filter((d) => cocokCabangAktif(d.cabang, fCab))
    .map((d) => {
      const isL3 = d.kolKkr.toUpperCase() === "L3";
      const isDowngrade = (skorKol[d.kol] || skorKol[d.kolKkr] || 1) > (skorKol[d.kolSblm] || 1);
      const isDpkTunggak = d.kategori === "DPK" && (d.tPokok > 0 || d.tBunga > 0);
      const isNpl = d.kategori === "KL" || d.kategori === "DIRAGUKAN" || d.kategori === "MACET";
      return { d, isL3, isDowngrade, isDpkTunggak, isNpl };
    })
    .filter((x) => x.isL3 || x.isDowngrade || x.isDpkTunggak || x.isNpl)
    .sort((a, b) => b.d.baki - a.d.baki);
});

const filtered = computed(() => {
  if (filterRisk.value === "L3") return watchItems.value.filter((x) => x.isL3);
  if (filterRisk.value === "DOWNGRADE") return watchItems.value.filter((x) => x.isDowngrade);
  if (filterRisk.value === "DPK_TUNGGAK") return watchItems.value.filter((x) => x.isDpkTunggak);
  if (filterRisk.value === "NPL") return watchItems.value.filter((x) => x.isNpl);
  return watchItems.value;
});

const kpiItems = computed<KpiSwipeItem[]>(() => {
  const bakiRisk = watchItems.value.reduce((s, x) => s + x.d.baki, 0);
  const cntL3 = watchItems.value.filter((x) => x.isL3).length;
  const cntDown = watchItems.value.filter((x) => x.isDowngrade).length;
  const cntNpl = watchItems.value.filter((x) => x.isNpl).length;
  return [
    { id: "all", label: "Total Pantauan Risiko", value: `${watchItems.value.length} Rek`, sub: formatRpRingkas(bakiRisk), tone: "warn" },
    { id: "l3", label: "Rekening L3 (Rawan NPL)", value: `${cntL3} Rek`, sub: "Prioritas penyelamatan", tone: "warn" },
    { id: "down", label: "Downgrade Kolektibilitas", value: `${cntDown} Rek`, sub: "Turun dari periode lalu", tone: "danger" },
    { id: "npl", label: "NPL Aktif (Kol 3–5)", value: `${cntNpl} Rek`, sub: "KL, Diragukan & Macet", tone: "danger" }
  ];
});
</script>

<template>
  <section class="pantau-wrap">
    <KpiSwipeStrip :items="kpiItems" />

    <div class="pills">
      <button type="button" class="pill" :class="{ active: filterRisk === 'ALL' }" @click="filterRisk = 'ALL'">
        Semua ({{ watchItems.length }})
      </button>
      <button type="button" class="pill" :class="{ active: filterRisk === 'L3' }" @click="filterRisk = 'L3'">
        Rekening L3
      </button>
      <button type="button" class="pill" :class="{ active: filterRisk === 'DOWNGRADE' }" @click="filterRisk = 'DOWNGRADE'">
        Downgrade
      </button>
      <button type="button" class="pill" :class="{ active: filterRisk === 'DPK_TUNGGAK' }" @click="filterRisk = 'DPK_TUNGGAK'">
        DPK Menunggak
      </button>
      <button type="button" class="pill" :class="{ active: filterRisk === 'NPL' }" @click="filterRisk = 'NPL'">
        NPL Aktif
      </button>
    </div>

    <div v-if="filtered.length === 0" class="empty-card">
      Tidak ada rekening berisiko untuk filter saat ini.
    </div>

    <div v-else class="risk-list">
      <article
        v-for="item in filtered.slice(0, 60)"
        :key="item.d.norek"
        class="risk-card"
        @click="selected = item.d"
      >
        <div class="risk-top">
          <div>
            <strong>{{ item.d.nama }}</strong>
            <div class="sub tabular-num">{{ item.d.norek }} • {{ item.d.kecamatan }}</div>
          </div>
          <strong class="baki tabular-num">{{ formatRpRingkas(item.d.baki) }}</strong>
        </div>

        <div class="risk-tags">
          <span v-if="item.isNpl" class="tag danger">NPL ({{ item.d.kategori }})</span>
          <span v-if="item.isL3" class="tag warn">L3 Rawan</span>
          <span v-if="item.isDowngrade" class="tag danger">Downgrade ({{ item.d.kolSblm || "?" }} → {{ item.d.kol }})</span>
          <span v-if="item.d.tPokok > 0" class="tag tabular-num">T.Pokok {{ formatRpRingkas(item.d.tPokok) }}</span>
        </div>
      </article>
    </div>

    <DebiturDetailModal :debitur="selected" @close="selected = null" />
  </section>
</template>

<style scoped>
.pills {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  margin-bottom: 12px;
}

.pills::-webkit-scrollbar {
  display: none;
}

.pill {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.pill.active {
  background: var(--text-primary);
  color: var(--bg-page);
}

.empty-card {
  padding: 28px 16px;
  text-align: center;
  border-radius: 18px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  font-size: 13px;
  color: var(--text-secondary);
}

.risk-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

@media (min-width: 768px) {
  .risk-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.risk-card {
  padding: 15px;
  border-radius: 18px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-soft);
  transition: border-color var(--ease-editorial);
  cursor: pointer;
}

.risk-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.sub {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.baki {
  font-size: 13.5px;
  white-space: nowrap;
}

.risk-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11px;
  font-weight: 700;
}

.tag.warn {
  background: rgba(245, 158, 11, 0.16);
  color: #f59e0b;
}

.tag.danger {
  background: rgba(239, 68, 68, 0.16);
  color: #ef4444;
}
</style>
