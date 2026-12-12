<script setup lang="ts">
import { computed, ref } from "vue";
import KpiSwipeStrip, { type KpiSwipeItem } from "./KpiSwipeStrip.vue";
import DebiturDetailModal from "./DebiturDetailModal.vue";
import { prismaStore } from "../stores/prismaStore";
import {
  cocokCabangAktif,
  formatRpRingkas,
  parseDateCustom,
  type DebiturRecord
} from "../utils/collectionParser";

const search = ref("");
const filterTipe = ref<"ALL" | "TOPUP" | "HAMPIR_LUNAS">("ALL");
const selected = ref<DebiturRecord | null>(null);

const kandidat = computed(() => {
  const fCab = prismaStore.selectedCabang || "ALL";
  const now = new Date();
  const q = search.value.trim().toLowerCase();

  return prismaStore.collectionItems
    .filter((d) => cocokCabangAktif(d.cabang, fCab) && d.kategori === "LANCAR" && d.plafond > 0)
    .map((d) => {
      const rasioBaki = d.plafond > 0 ? (d.baki / d.plafond) * 100 : 100;
      const dAkhir = parseDateCustom(d.tglSampai);
      const sisaBulan = dAkhir
        ? Math.max(0, (dAkhir.getFullYear() - now.getFullYear()) * 12 + (dAkhir.getMonth() - now.getMonth()))
        : 99;
      const isTopUp = rasioBaki <= 50 && d.tPokok <= 0;
      const isHampirLunas = sisaBulan <= 6 && d.tPokok <= 0;
      return { d, rasioBaki, sisaBulan, isTopUp, isHampirLunas, potensiPlafond: Math.max(0, d.plafond - d.baki) };
    })
    .filter((x) => {
      if (!x.isTopUp && !x.isHampirLunas) return false;
      if (filterTipe.value === "TOPUP" && !x.isTopUp) return false;
      if (filterTipe.value === "HAMPIR_LUNAS" && !x.isHampirLunas) return false;
      if (q && !`${x.d.nama} ${x.d.norek} ${x.d.kecamatan}`.toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => b.potensiPlafond - a.potensiPlafond);
});

const kpiItems = computed<KpiSwipeItem[]>(() => {
  const totPotensi = kandidat.value.reduce((s, x) => s + x.potensiPlafond, 0);
  const cntTopUp = kandidat.value.filter((x) => x.isTopUp).length;
  const cntLunas = kandidat.value.filter((x) => x.isHampirLunas).length;
  return [
    { id: "all", label: "Kandidat Potensi Kredit", value: `${kandidat.value.length} Rek`, sub: "Nasabah Lancar Prima" },
    { id: "nom", label: "Estimasi Ruang Top Up", value: formatRpRingkas(totPotensi), sub: "Selisih Plafond - Baki", tone: "good" },
    { id: "topup", label: "Sisa Baki ≤ 50%", value: `${cntTopUp} Rek`, sub: "Siap ditawari Suplesi" },
    { id: "lunas", label: "Hampir Lunas (≤ 6 Bln)", value: `${cntLunas} Rek`, sub: "Prioritas retensi", tone: "warn" }
  ];
});
</script>

<template>
  <section class="potensi-wrap">
    <KpiSwipeStrip :items="kpiItems" />

    <div class="toolbar">
      <input v-model="search" type="search" placeholder="Cari nasabah potensi, norek, atau kecamatan..." />
      <div class="pills">
        <button type="button" class="pill" :class="{ active: filterTipe === 'ALL' }" @click="filterTipe = 'ALL'">
          Semua ({{ kandidat.length }})
        </button>
        <button type="button" class="pill" :class="{ active: filterTipe === 'TOPUP' }" @click="filterTipe = 'TOPUP'">
          Baki ≤ 50%
        </button>
        <button type="button" class="pill" :class="{ active: filterTipe === 'HAMPIR_LUNAS' }" @click="filterTipe = 'HAMPIR_LUNAS'">
          Hampir Lunas ≤ 6 Bln
        </button>
      </div>
    </div>

    <div v-if="kandidat.length === 0" class="empty-card">
      Belum ada kandidat potensi kredit pada cabang/filter saat ini.
    </div>

    <div v-else class="card-grid">
      <article
        v-for="item in kandidat.slice(0, 60)"
        :key="item.d.norek"
        class="pot-card"
        @click="selected = item.d"
      >
        <div class="pot-top">
          <div>
            <strong>{{ item.d.nama }}</strong>
            <div class="sub tabular-num">{{ item.d.norek }} • {{ item.d.kecamatan }}</div>
          </div>
          <span class="ratio-pill tabular-num">{{ item.rasioBaki.toFixed(0) }}% baki</span>
        </div>

        <div class="pot-mid tabular-num">
          <span>Plafond: <strong>{{ formatRpRingkas(item.d.plafond) }}</strong></span>
          <span>Ruang Top Up: <strong class="good">{{ formatRpRingkas(item.potensiPlafond) }}</strong></span>
        </div>

        <div class="pot-tags">
          <span v-if="item.isTopUp" class="tag">Top Up ≤ 50%</span>
          <span v-if="item.isHampirLunas" class="tag warn">Sisa {{ item.sisaBulan }} bln</span>
        </div>
      </article>
    </div>

    <DebiturDetailModal :debitur="selected" @close="selected = null" />
  </section>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 12px;
}

.toolbar input {
  flex: 1 1 220px;
  height: 40px;
  padding: 0 12px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
}

.pills {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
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

.card-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

@media (min-width: 768px) {
  .card-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.pot-card {
  padding: 15px;
  border-radius: 18px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-soft);
  transition: border-color var(--ease-editorial), transform var(--ease-editorial);
  cursor: pointer;
}

.pot-top,
.pot-mid {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sub {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.ratio-pill {
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(34, 197, 94, 0.16);
  color: #22c55e;
  font-size: 11px;
  font-weight: 700;
}

.pot-mid {
  margin: 10px 0 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border-hairline);
  font-size: 12.5px;
  color: var(--text-secondary);
}

.pot-mid strong {
  color: var(--text-primary);
}

.pot-mid strong.good {
  color: #22c55e;
}

.pot-tags {
  display: flex;
  gap: 6px;
}

.tag {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11px;
  font-weight: 600;
}

.tag.warn {
  background: rgba(245, 158, 11, 0.16);
  color: #f59e0b;
}
</style>
