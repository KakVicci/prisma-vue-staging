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
  type DebiturRecord,
  type KolektibilitasKategori
} from "../utils/collectionParser";

const search = ref("");
const filterKol = ref<"ALL" | KolektibilitasKategori>("ALL");
const filterTunggakan = ref<"ALL" | "TUNGGAKAN" | "LAPIS_OK">("ALL");
const sortBy = ref<"baki" | "tunggakan" | "riwayat" | "nama">("baki");
const page = ref(1);
const pageSize = 50;
const selectedDebitur = ref<DebiturRecord | null>(null);

watch([search, filterKol, filterTunggakan, sortBy, () => prismaStore.selectedCabang], () => {
  page.value = 1;
});

const enrichedRows = computed(() => {
  const q = search.value.trim().toLowerCase();
  const fCab = prismaStore.selectedCabang || "ALL";
  const result = [];

  for (const d of prismaStore.collectionItems) {
    if (!cocokCabangAktif(d.cabang, fCab)) continue;
    if (filterKol.value !== "ALL" && d.kategori !== filterKol.value) continue;

    if (q) {
      const hay = `${d.nama} ${d.norek} ${d.kecamatan} ${d.alamat}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    const evalPokok = evaluasiPokokDebitur(d);
    if (filterTunggakan.value === "TUNGGAKAN" && d.tPokok <= 0 && d.tBunga <= 0) continue;
    if (filterTunggakan.value === "LAPIS_OK" && !evalPokok.terbayar) continue;

    const tl = getRiwayatTindakLanjut(prismaStore.logTagihMap, d.norek);
    const surat = getRiwayatSurat(prismaStore.logTagihMap, d.norek);

    result.push({
      d,
      evalPokok,
      tlCount: tl.length,
      lastSurat: surat[0]?.jenis || ""
    });
  }

  result.sort((a, b) => {
    if (sortBy.value === "tunggakan") return (b.d.tPokok + b.d.tBunga) - (a.d.tPokok + a.d.tBunga);
    if (sortBy.value === "riwayat") return b.tlCount - a.tlCount || b.d.baki - a.d.baki;
    if (sortBy.value === "nama") return a.d.nama.localeCompare(b.d.nama, "id");
    return b.d.baki - a.d.baki;
  });

  return result;
});

const summary = computed(() => {
  let totBaki = 0;
  let totTPokok = 0;
  let lapisOk = 0;
  for (const r of enrichedRows.value) {
    totBaki += r.d.baki;
    totTPokok += r.d.tPokok;
    if (r.evalPokok.terbayar) lapisOk++;
  }
  return { count: enrichedRows.value.length, totBaki, totTPokok, lapisOk };
});

const totalPages = computed(() => Math.max(1, Math.ceil(enrichedRows.value.length / pageSize)));
const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize;
  return enrichedRows.value.slice(start, start + pageSize);
});
</script>

<template>
  <section class="coll-wrap">
    <!-- Summary Strip -->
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
        <span>Total Tunggakan Pokok</span>
        <strong>{{ formatRpRingkas(summary.totTPokok) }}</strong>
      </div>
      <div class="kpi-box">
        <span>Pokok Terbayar (Lapis 1/2)</span>
        <strong>{{ summary.lapisOk.toLocaleString("id-ID") }} Rek</strong>
      </div>
    </div>

    <!-- Filter Controls -->
    <div class="toolbar">
      <input
        v-model="search"
        type="search"
        class="search-input"
        placeholder="Cari nama debitur, norek, atau kecamatan..."
      />

      <select v-model="filterTunggakan" aria-label="Filter status tunggakan">
        <option value="ALL">Semua Status</option>
        <option value="TUNGGAKAN">Ada Tunggakan (&gt; 0)</option>
        <option value="LAPIS_OK">Pokok Terbayar (Lapis 1/2)</option>
      </select>

      <select v-model="sortBy" aria-label="Urutkan nominatif">
        <option value="baki">Urut: Baki Terbesar</option>
        <option value="tunggakan">Urut: Tunggakan Terbesar</option>
        <option value="riwayat">Urut: Riwayat Tindak Lanjut</option>
        <option value="nama">Urut: Nama A–Z</option>
      </select>
    </div>

    <div class="kol-pills">
      <button
        v-for="k in (['ALL', 'LANCAR', 'DPK', 'KL', 'DIRAGUKAN', 'MACET'] as const)"
        :key="k"
        type="button"
        class="pill"
        :class="{ active: filterKol === k }"
        @click="filterKol = k"
      >
        {{ k === "ALL" ? "Semua Kol" : k === "KL" ? "Kurang Lancar" : k }}
      </button>
    </div>

    <div v-if="pagedRows.length === 0" class="empty-card">
      Tidak ada data nominatif yang cocok (pastikan sudah login &amp; sinkronisasi ke Code.gs).
    </div>

    <template v-else>
      <!-- Desktop Table -->
      <div class="table-card">
        <table class="nomi-table">
          <thead>
            <tr>
              <th>Debitur / Norek</th>
              <th>Kol</th>
              <th class="num">Baki Debet</th>
              <th class="num">T. Pokok</th>
              <th>Status Pokok</th>
              <th>Riwayat</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in pagedRows"
              :key="row.d.norek"
              class="nomi-row"
              @click="selectedDebitur = row.d"
            >
              <td>
                <div class="deb-name">{{ row.d.nama }}</div>
                <div class="deb-sub tabular-num">{{ row.d.norek }} • {{ row.d.kecamatan }}</div>
              </td>
              <td>
                <span class="kol-badge" :class="row.d.kategori.toLowerCase()">
                  {{ row.d.kol || row.d.kategori }}
                </span>
              </td>
              <td class="num tabular-num"><strong>{{ formatRpBulat(row.d.baki) }}</strong></td>
              <td class="num tabular-num" :class="{ danger: row.d.tPokok > 0 }">
                {{ formatRpBulat(row.d.tPokok) }}
              </td>
              <td>
                <span class="lapis-tag" :class="{ ok: row.evalPokok.terbayar }">
                  {{ row.evalPokok.terbayar ? `Lapis ${row.evalPokok.lapis}` : "Belum" }}
                </span>
              </td>
              <td>
                <div class="riwayat-cell">
                  <span class="tl-badge tabular-num">{{ row.tlCount }} log</span>
                  <span v-if="row.lastSurat" class="surat-badge">{{ row.lastSurat }}</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Mobile Card List -->
      <div class="mob-list">
        <article
          v-for="row in pagedRows"
          :key="`mob-${row.d.norek}`"
          class="mob-card"
          @click="selectedDebitur = row.d"
        >
          <div class="mob-top">
            <div>
              <div class="deb-name">{{ row.d.nama }}</div>
              <div class="deb-sub tabular-num">{{ row.d.norek }} • {{ row.d.kecamatan }}</div>
            </div>
            <span class="kol-badge" :class="row.d.kategori.toLowerCase()">
              {{ row.d.kol || row.d.kategori }}
            </span>
          </div>

          <div class="mob-mid tabular-num">
            <span>Baki: <strong>{{ formatRpRingkas(row.d.baki) }}</strong></span>
            <span>T.Pokok: <strong :class="{ danger: row.d.tPokok > 0 }">{{ formatRpRingkas(row.d.tPokok) }}</strong></span>
          </div>

          <div class="mob-foot">
            <span class="lapis-tag" :class="{ ok: row.evalPokok.terbayar }">
              {{ row.evalPokok.terbayar ? `Terbayar Lapis ${row.evalPokok.lapis}` : "Pokok Belum" }}
            </span>
            <div class="riwayat-cell">
              <span class="tl-badge tabular-num">{{ row.tlCount }} tindak lanjut</span>
              <span v-if="row.lastSurat" class="surat-badge">{{ row.lastSurat }}</span>
            </div>
          </div>
        </article>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="pager tabular-num">
        <button type="button" :disabled="page <= 1" @click="page--">← Sebelumnya</button>
        <span>Halaman {{ page }} / {{ totalPages }}</span>
        <button type="button" :disabled="page >= totalPages" @click="page++">Berikutnya →</button>
      </div>
    </template>

    <DebiturDetailModal :debitur="selectedDebitur" @close="selectedDebitur = null" />
  </section>
</template>

<style scoped>
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 12px;
}

@media (min-width: 768px) {
  .kpi-strip {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.kpi-box {
  padding: 12px 14px;
  border-radius: 16px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
}

.kpi-box span {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
  margin-bottom: 3px;
}

.kpi-box strong {
  font-size: 14.5px;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.search-input,
.toolbar select {
  height: 40px;
  padding: 0 12px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
}

.search-input {
  flex: 1 1 220px;
}

.kol-pills {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  margin-bottom: 12px;
}

.kol-pills::-webkit-scrollbar {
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

.table-card {
  display: none;
}

@media (min-width: 768px) {
  .table-card {
    display: block;
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 18px;
    overflow: hidden;
  }

  .mob-list {
    display: none;
  }
}

.nomi-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.nomi-table th,
.nomi-table td {
  padding: 11px 14px;
  text-align: left;
  border-bottom: 1px solid var(--border-hairline);
}

.nomi-table th {
  font-size: 11.5px;
  color: var(--text-secondary);
  background: var(--bg-surface-soft);
}

.nomi-table .num {
  text-align: right;
}

.nomi-row {
  cursor: pointer;
}

.nomi-row:hover {
  background: var(--bg-surface-soft);
}

.deb-name {
  font-weight: 600;
  font-size: 13.5px;
}

.deb-sub {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.danger {
  color: #ef4444;
}

.kol-badge,
.lapis-tag,
.tl-badge,
.surat-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.kol-badge.lancar {
  background: rgba(34, 197, 94, 0.16);
  color: #22c55e;
}

.kol-badge.dpk {
  background: rgba(245, 158, 11, 0.16);
  color: #f59e0b;
}

.kol-badge.kl,
.kol-badge.diragukan,
.kol-badge.macet {
  background: rgba(239, 68, 68, 0.16);
  color: #ef4444;
}

.lapis-tag {
  background: var(--bg-surface-soft);
  color: var(--text-secondary);
}

.lapis-tag.ok {
  background: rgba(34, 197, 94, 0.16);
  color: #22c55e;
}

.riwayat-cell {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.tl-badge {
  background: var(--bg-surface-soft);
  color: var(--text-primary);
}

.surat-badge {
  background: rgba(245, 158, 11, 0.22);
  color: #f59e0b;
}

.mob-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mob-card {
  padding: 14px;
  border-radius: 16px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  cursor: pointer;
}

.mob-top,
.mob-mid,
.mob-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.mob-mid {
  margin: 8px 0;
  padding: 8px 0;
  border-top: 1px solid var(--border-hairline);
  border-bottom: 1px solid var(--border-hairline);
  font-size: 12.5px;
  color: var(--text-secondary);
}

.mob-mid strong {
  color: var(--text-primary);
}

.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 14px;
  font-size: 12.5px;
}

.pager button {
  height: 36px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.pager button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
