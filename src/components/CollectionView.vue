<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { prismaStore } from "../stores/prismaStore";
import DebiturDetailModal from "./DebiturDetailModal.vue";
import {
  evaluasiPokokDebitur,
  getRiwayatSurat,
  getRiwayatTindakLanjut
} from "../utils/collectionLogs";
import {
  cocokCabangAktif,
  formatRpBulat,
  formatRpRingkas,
  type DebiturRecord
} from "../utils/collectionParser";

type SortCol = "norek" | "nama" | "kelurahan" | "kecamatan" | "baki" | "tPokok" | "tBunga" | "kol" | "riwayat";

const search = ref("");
const filterKec = ref("ALL");
const filterKel = ref("ALL");
const filterKol = ref<"ALL" | "1" | "2" | "3">("ALL");
const mobileFilterOpen = ref(false);
const sortCol = ref<SortCol>("baki");
const sortDir = ref<"asc" | "desc">("desc");
const page = ref(1);
const pageSize = 50;
const selectedDebitur = ref<DebiturRecord | null>(null);

const cabangRows = computed(() => {
  const fCab = prismaStore.selectedCabang || "ALL";
  return prismaStore.collectionItems.filter((d) => cocokCabangAktif(d.cabang, fCab));
});

const kecamatanOptions = computed(() => {
  const set = new Set<string>();
  for (const d of cabangRows.value) {
    if (d.kecamatan) set.add(d.kecamatan);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
});

const kelurahanOptions = computed(() => {
  const set = new Set<string>();
  for (const d of cabangRows.value) {
    if (filterKec.value !== "ALL" && d.kecamatan !== filterKec.value) continue;
    if (d.kelurahan) set.add(d.kelurahan);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
});

watch(filterKec, () => {
  filterKel.value = "ALL";
});

watch([search, filterKec, filterKel, filterKol, sortCol, sortDir, () => prismaStore.selectedCabang], () => {
  page.value = 1;
});

function toggleSort(col: SortCol) {
  if (sortCol.value === col) {
    sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
  } else {
    sortCol.value = col;
    sortDir.value = col === "nama" || col === "norek" || col === "kelurahan" || col === "kecamatan" ? "asc" : "desc";
  }
}

function sortArrow(col: SortCol): string {
  if (sortCol.value !== col) return "";
  return sortDir.value === "asc" ? " ↑" : " ↓";
}

const enrichedRows = computed(() => {
  const q = search.value.trim().toLowerCase();
  const result = [];

  for (const d of cabangRows.value) {
    if (filterKec.value !== "ALL" && d.kecamatan !== filterKec.value) continue;
    if (filterKel.value !== "ALL" && d.kelurahan !== filterKel.value) continue;

    if (filterKol.value === "1" && d.kategori !== "LANCAR") continue;
    if (filterKol.value === "2" && d.kategori !== "DPK") continue;
    if (filterKol.value === "3" && d.kategori !== "KL" && d.kategori !== "DIRAGUKAN" && d.kategori !== "MACET") {
      continue;
    }

    if (q) {
      const hay = `${d.nama} ${d.norek} ${d.kelurahan} ${d.kecamatan} ${d.alamat}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    const evalPokok = evaluasiPokokDebitur(d);
    const tl = getRiwayatTindakLanjut(prismaStore.logTagihMap, d.norek);
    const surat = getRiwayatSurat(prismaStore.logTagihMap, d.norek);

    result.push({
      d,
      evalPokok,
      tlCount: tl.length,
      lastSurat: surat[0]?.jenis || ""
    });
  }

  const mul = sortDir.value === "asc" ? 1 : -1;
  result.sort((a, b) => {
    switch (sortCol.value) {
      case "norek":
        return mul * a.d.norek.localeCompare(b.d.norek, "id");
      case "nama":
        return mul * a.d.nama.localeCompare(b.d.nama, "id");
      case "kelurahan":
        return mul * a.d.kelurahan.localeCompare(b.d.kelurahan, "id");
      case "kecamatan":
        return mul * a.d.kecamatan.localeCompare(b.d.kecamatan, "id");
      case "tPokok":
        return mul * (a.d.tPokok - b.d.tPokok);
      case "tBunga":
        return mul * (a.d.tBunga - b.d.tBunga);
      case "kol":
        return mul * a.d.kol.localeCompare(b.d.kol, "id");
      case "riwayat":
        return mul * (a.tlCount - b.tlCount);
      default:
        return mul * (a.d.baki - b.d.baki);
    }
  });

  return result;
});

const summary = computed(() => {
  let totBaki = 0;
  let totTPokok = 0;
  let totTBunga = 0;
  let lapisOk = 0;
  for (const r of enrichedRows.value) {
    totBaki += r.d.baki;
    totTPokok += r.d.tPokok;
    totTBunga += r.d.tBunga;
    if (r.evalPokok.terbayar) lapisOk++;
  }
  return { count: enrichedRows.value.length, totBaki, totTPokok, totTBunga, lapisOk };
});

const totalPages = computed(() => Math.max(1, Math.ceil(enrichedRows.value.length / pageSize)));
const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize;
  return enrichedRows.value.slice(start, start + pageSize);
});

function exportCsv() {
  const header = ["ID Rekening", "Nama Debitur", "Kelurahan", "Kecamatan", "Baki Debet", "Tunggakan Pokok", "Tunggakan Bunga", "Kol", "Status Pokok"];
  const lines = [header.join(",")];
  for (const r of enrichedRows.value) {
    const vals = [
      r.d.norek,
      r.d.nama,
      r.d.kelurahan,
      r.d.kecamatan,
      r.d.baki,
      r.d.tPokok,
      r.d.tBunga,
      r.d.kol,
      r.evalPokok.terbayar ? `Lapis ${r.evalPokok.lapis}` : "Belum"
    ].map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`);
    lines.push(vals.join(","));
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Nominatif_PRISMA_${prismaStore.selectedCabang}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <section class="coll-wrap">
    <!-- Ringkasan KPI -->
    <div class="kpi-strip tabular-num">
      <div class="kpi-box">
        <span>Debitur Terfilter</span>
        <strong>{{ summary.count.toLocaleString("id-ID") }} Rek</strong>
      </div>
      <div class="kpi-box">
        <span>Total Baki Debet</span>
        <strong>{{ formatRpRingkas(summary.totBaki) }}</strong>
      </div>
      <div class="kpi-box">
        <span>Tunggakan Pokok / Bunga</span>
        <strong>{{ formatRpRingkas(summary.totTPokok) }} / {{ formatRpRingkas(summary.totTBunga) }}</strong>
      </div>
      <div class="kpi-box">
        <span>Pokok Terbayar (Lapis 1/2)</span>
        <strong>{{ summary.lapisOk.toLocaleString("id-ID") }} Rek</strong>
      </div>
    </div>

    <!-- Kartu Utama Nominatif persis V264 (#modul-collection) -->
    <div class="collection-main-card">
      <div class="collection-filter-bar">
        <div class="search-row">
          <input
            v-model="search"
            type="search"
            class="search-input"
            placeholder="Cari debitur atau no. rekening..."
          />
          <button
            type="button"
            class="mob-filter-btn"
            :class="{ active: mobileFilterOpen }"
            @click="mobileFilterOpen = !mobileFilterOpen"
          >
            Filter
          </button>
          <button type="button" class="export-btn" @click="exportCsv">
            Export CSV
          </button>
        </div>

        <div class="select-grid" :class="{ 'mob-open': mobileFilterOpen }">
          <select v-model="filterKec" aria-label="Filter Kecamatan">
            <option value="ALL">Semua Kecamatan</option>
            <option v-for="k in kecamatanOptions" :key="k" :value="k">{{ k }}</option>
          </select>

          <select v-model="filterKel" aria-label="Filter Kelurahan">
            <option value="ALL">Semua Kelurahan</option>
            <option v-for="kel in kelurahanOptions" :key="kel" :value="kel">{{ kel }}</option>
          </select>

          <select v-model="filterKol" aria-label="Filter Kolektibilitas">
            <option value="ALL">Semua Kolektibilitas</option>
            <option value="1">Kol 1 (Lancar)</option>
            <option value="2">Kol 2 (DPK)</option>
            <option value="3">Kol 3-5 (NPL)</option>
          </select>
        </div>
      </div>

      <div v-if="pagedRows.length === 0" class="empty-state">
        <strong>Tidak ada data debitur</strong>
        <span>Coba ubah filter wilayah/kolektibilitas atau tekan tombol Sync DB di kanan atas.</span>
      </div>

      <template v-else>
        <!-- Tabel Desktop persis kolom V264 (klik header untuk sort) -->
        <div class="table-scroll">
          <table class="coll-table tabular-num">
            <thead>
              <tr>
                <th @click="toggleSort('norek')">ID Rekening{{ sortArrow("norek") }}</th>
                <th @click="toggleSort('nama')">Nama Debitur{{ sortArrow("nama") }}</th>
                <th @click="toggleSort('kelurahan')">Kelurahan{{ sortArrow("kelurahan") }}</th>
                <th @click="toggleSort('kecamatan')">Kecamatan{{ sortArrow("kecamatan") }}</th>
                <th class="num" @click="toggleSort('baki')">Baki Debet{{ sortArrow("baki") }}</th>
                <th class="num" @click="toggleSort('tPokok')">Tunggakan Pokok{{ sortArrow("tPokok") }}</th>
                <th class="num" @click="toggleSort('tBunga')">Tunggakan Bunga{{ sortArrow("tBunga") }}</th>
                <th class="center" @click="toggleSort('kol')">Kol{{ sortArrow("kol") }}</th>
                <th class="center">Pokok</th>
                <th class="center" @click="toggleSort('riwayat')">Riwayat{{ sortArrow("riwayat") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="r in pagedRows"
                :key="r.d.norek"
                class="row-clickable"
                @click="selectedDebitur = r.d"
              >
                <td class="mono-id">{{ r.d.norek }}</td>
                <td class="deb-name">{{ r.d.nama }}</td>
                <td class="muted-cell">{{ r.d.kelurahan || "—" }}</td>
                <td class="muted-cell">{{ r.d.kecamatan || "—" }}</td>
                <td class="num bold-cell">{{ formatRpBulat(r.d.baki) }}</td>
                <td class="num" :class="{ 'text-danger': r.d.tPokok > 0 }">
                  {{ formatRpBulat(r.d.tPokok) }}
                </td>
                <td class="num" :class="{ 'text-danger': r.d.tBunga > 0 }">
                  {{ formatRpBulat(r.d.tBunga) }}
                </td>
                <td class="center">
                  <span class="kol-badge" :class="r.d.kategori.toLowerCase()">{{ r.d.kol }}</span>
                </td>
                <td class="center">
                  <span class="lapis-badge" :class="r.evalPokok.terbayar ? 'ok' : 'pending'">
                    {{ r.evalPokok.terbayar ? `L${r.evalPokok.lapis}` : "Belum" }}
                  </span>
                </td>
                <td class="center">
                  <span class="log-badge">{{ r.tlCount }} log</span>
                  <span v-if="r.lastSurat" class="surat-mini">{{ r.lastSurat }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Daftar Kartu Mobile -->
        <div class="mobile-list">
          <article
            v-for="r in pagedRows"
            :key="`m-${r.d.norek}`"
            class="mobile-card"
            @click="selectedDebitur = r.d"
          >
            <div class="mc-top">
              <div>
                <strong>{{ r.d.nama }}</strong>
                <div class="mc-sub tabular-num">{{ r.d.norek }} • {{ r.d.kelurahan || r.d.kecamatan }}</div>
              </div>
              <span class="kol-badge" :class="r.d.kategori.toLowerCase()">Kol {{ r.d.kol }}</span>
            </div>
            <div class="mc-grid tabular-num">
              <div>
                <span>Baki Debet</span>
                <strong>{{ formatRpBulat(r.d.baki) }}</strong>
              </div>
              <div>
                <span>T. Pokok / Bunga</span>
                <strong :class="{ 'text-danger': r.d.tPokok + r.d.tBunga > 0 }">
                  {{ formatRpRingkas(r.d.tPokok) }} / {{ formatRpRingkas(r.d.tBunga) }}
                </strong>
              </div>
            </div>
            <div class="mc-foot">
              <span class="lapis-badge" :class="r.evalPokok.terbayar ? 'ok' : 'pending'">
                {{ r.evalPokok.terbayar ? `Pokok Lapis ${r.evalPokok.lapis}` : "Pokok Belum" }}
              </span>
              <span class="log-badge">{{ r.tlCount }} log</span>
            </div>
          </article>
        </div>

        <!-- Paginasi -->
        <div class="pager tabular-num">
          <span>
            Menampilkan {{ (page - 1) * pageSize + 1 }}–{{ Math.min(page * pageSize, enrichedRows.length) }}
            dari {{ enrichedRows.length.toLocaleString("id-ID") }} debitur
          </span>
          <div class="pager-btns">
            <button type="button" :disabled="page <= 1" @click="page--">‹ Prev</button>
            <span>Hal {{ page }} / {{ totalPages }}</span>
            <button type="button" :disabled="page >= totalPages" @click="page++">Next ›</button>
          </div>
        </div>
      </template>
    </div>

    <DebiturDetailModal :debitur="selectedDebitur" @close="selectedDebitur = null" />
  </section>
</template>

<style scoped>
.coll-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.kpi-strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (min-width: 820px) {
  .kpi-strip {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.kpi-box {
  padding: 13px 15px;
  border-radius: 16px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-soft);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.kpi-box span {
  font-size: 11px;
  color: var(--text-secondary);
}

.kpi-box strong {
  font-size: 15px;
  font-weight: 700;
}

.collection-main-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 18px;
  box-shadow: var(--shadow-soft);
  overflow: hidden;
}

.collection-filter-bar {
  padding: 14px;
  border-bottom: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.search-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.search-input {
  flex: 1;
  min-width: 0;
  height: 38px;
  padding: 0 13px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
}

.mob-filter-btn,
.export-btn {
  height: 38px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.mob-filter-btn.active {
  background: var(--text-primary);
  color: var(--bg-page);
}

@media (min-width: 768px) {
  .mob-filter-btn {
    display: none;
  }
}

.select-grid {
  display: none;
  grid-template-columns: 1fr;
  gap: 8px;
}

.select-grid.mob-open {
  display: grid;
}

@media (min-width: 768px) {
  .select-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.select-grid select {
  height: 36px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
}

.empty-state {
  padding: 40px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  text-align: center;
  font-size: 13px;
  color: var(--text-secondary);
}

.empty-state strong {
  color: var(--text-primary);
}

.table-scroll {
  display: none;
  overflow-x: auto;
}

@media (min-width: 860px) {
  .table-scroll {
    display: block;
  }
}

.coll-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.coll-table th {
  padding: 11px 12px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  color: var(--text-secondary);
  background: var(--bg-surface-soft);
  border-bottom: 1px solid var(--border-hairline);
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
}

.coll-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-hairline);
  vertical-align: middle;
}

.coll-table th.num,
.coll-table td.num {
  text-align: right;
  white-space: nowrap;
}

.coll-table th.center,
.coll-table td.center {
  text-align: center;
  white-space: nowrap;
}

.row-clickable {
  cursor: pointer;
}

.row-clickable:hover {
  background: var(--bg-surface-soft);
}

.mono-id {
  font-size: 11.5px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.deb-name {
  font-weight: 700;
}

.muted-cell {
  color: var(--text-secondary);
  font-size: 12px;
}

.bold-cell {
  font-weight: 700;
}

.text-danger {
  color: #dc2626;
  font-weight: 600;
}

.kol-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
}

.kol-badge.lancar {
  background: rgba(34, 197, 94, 0.14);
  color: #16a34a;
}

.kol-badge.dpk {
  background: rgba(245, 158, 11, 0.16);
  color: #d97706;
}

.kol-badge.kl,
.kol-badge.diragukan,
.kol-badge.macet {
  background: rgba(239, 68, 68, 0.16);
  color: #dc2626;
}

.lapis-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}

.lapis-badge.ok {
  background: rgba(34, 197, 94, 0.14);
  color: #16a34a;
}

.lapis-badge.pending {
  background: var(--bg-surface-soft);
  color: var(--text-secondary);
}

.log-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11px;
  font-weight: 600;
}

.surat-mini {
  display: inline-block;
  margin-left: 4px;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(239, 68, 68, 0.14);
  color: #dc2626;
  font-size: 10px;
  font-weight: 700;
}

.mobile-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
}

@media (min-width: 860px) {
  .mobile-list {
    display: none;
  }
}

.mobile-card {
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
}

.mc-top,
.mc-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.mc-sub {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.mc-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  font-size: 12px;
}

.mc-grid span {
  display: block;
  font-size: 10.5px;
  color: var(--text-secondary);
}

.pager {
  padding: 12px 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  color: var(--text-secondary);
}

.pager-btns {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pager-btns button {
  padding: 5px 11px;
  border-radius: 8px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.pager-btns button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
