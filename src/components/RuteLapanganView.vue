<script setup lang="ts">
import { computed, ref } from "vue";
import { prismaStore } from "../stores/prismaStore";
import { formatWaNumber } from "../utils/collectionLogs";
import { cocokCabangAktif, formatRpRingkas, type DebiturRecord } from "../utils/collectionParser";

const filterKec = ref("ALL");
const selectedNoreks = ref<string[]>([]);

const kecamatanList = computed(() => {
  const fCab = prismaStore.selectedCabang || "ALL";
  const set = new Set<string>();
  for (const d of prismaStore.collectionItems) {
    if (cocokCabangAktif(d.cabang, fCab) && d.kecamatan) set.add(d.kecamatan);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
});

const prioritas = computed(() => {
  const fCab = prismaStore.selectedCabang || "ALL";
  return prismaStore.collectionItems
    .filter((d) => {
      if (!cocokCabangAktif(d.cabang, fCab)) return false;
      if (filterKec.value !== "ALL" && d.kecamatan !== filterKec.value) return false;
      return d.tPokok > 0 || d.tBunga > 0 || d.kategori !== "LANCAR";
    })
    .sort((a, b) => (b.tPokok + b.tBunga) - (a.tPokok + a.tBunga) || b.baki - a.baki)
    .slice(0, 50);
});

function toggleStop(norek: string) {
  const idx = selectedNoreks.value.indexOf(norek);
  if (idx >= 0) selectedNoreks.value.splice(idx, 1);
  else if (selectedNoreks.value.length < 10) selectedNoreks.value.push(norek);
}

const selectedStops = computed<DebiturRecord[]>(() =>
  selectedNoreks.value
    .map((n) => prismaStore.collectionItems.find((d) => d.norek === n))
    .filter((x): x is DebiturRecord => Boolean(x))
);

const multiMapsUrl = computed(() => {
  if (selectedStops.value.length === 0) return "";
  const locs = selectedStops.value.map((d) =>
    encodeURIComponent([d.alamat, d.kelurahan, d.kecamatan, "Tulungagung"].filter(Boolean).join(", "))
  );
  if (locs.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${locs[0]}`;
  }
  const dest = locs[locs.length - 1];
  const waypoints = locs.slice(0, -1).join("|");
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}&waypoints=${waypoints}`;
});
</script>

<template>
  <section class="rute-wrap">
    <div class="rute-header">
      <div>
        <h2>Perencana Rute Lapangan</h2>
        <p class="sub">Pilih hingga 10 debitur prioritas untuk membuat rute multi-titik Google Maps.</p>
      </div>
      <select v-model="filterKec" aria-label="Filter kecamatan">
        <option value="ALL">Semua Kecamatan</option>
        <option v-for="k in kecamatanList" :key="k" :value="k">{{ k }}</option>
      </select>
    </div>

    <div v-if="selectedStops.length > 0" class="route-bar">
      <span class="tabular-num"><strong>{{ selectedStops.length }}</strong> titik dipilih</span>
      <div class="route-actions">
        <a :href="multiMapsUrl" target="_blank" rel="noopener" class="btn-maps">
          Buka Rute Google Maps ({{ selectedStops.length }} Titik)
        </a>
        <button type="button" class="btn-clear" @click="selectedNoreks = []">Reset</button>
      </div>
    </div>

    <div v-if="prioritas.length === 0" class="empty-card">
      Tidak ada debitur prioritas penagihan pada kecamatan/cabang terpilih.
    </div>

    <div v-else class="stop-list">
      <article
        v-for="d in prioritas"
        :key="d.norek"
        class="stop-card"
        :class="{ picked: selectedNoreks.includes(d.norek) }"
        @click="toggleStop(d.norek)"
      >
        <div class="stop-top">
          <div class="check-row">
            <input type="checkbox" :checked="selectedNoreks.includes(d.norek)" @click.stop="toggleStop(d.norek)" />
            <div>
              <strong>{{ d.nama }}</strong>
              <div class="sub tabular-num">{{ d.norek }} • {{ d.kecamatan }}</div>
            </div>
          </div>
          <strong class="danger tabular-num">{{ formatRpRingkas(d.tPokok + d.tBunga) }}</strong>
        </div>

        <p class="addr">{{ [d.alamat, d.kelurahan, d.kecamatan].filter(Boolean).join(", ") || "-" }}</p>

        <div class="stop-foot" @click.stop>
          <a
            v-if="formatWaNumber(d.hp)"
            :href="`https://wa.me/${formatWaNumber(d.hp)}`"
            target="_blank"
            rel="noopener"
            class="mini-link"
          >
            WhatsApp
          </a>
          <a
            :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([d.alamat, d.kecamatan].filter(Boolean).join(', '))}`"
            target="_blank"
            rel="noopener"
            class="mini-link"
          >
            Peta Titik
          </a>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.rute-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.rute-header h2 {
  margin: 0 0 2px;
  font-size: 16px;
}

.sub {
  margin: 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.rute-header select {
  height: 38px;
  padding: 0 12px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12.5px;
}

.route-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  margin-bottom: 12px;
  border-radius: 18px;
  background: var(--text-primary);
  color: var(--bg-page);
  font-size: 13px;
}

.route-actions {
  display: flex;
  gap: 8px;
}

.btn-maps,
.btn-clear {
  padding: 7px 12px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}

.btn-maps {
  background: var(--bg-page);
  color: var(--text-primary);
}

.btn-clear {
  border: 1px solid color-mix(in srgb, var(--bg-page) 40%, transparent);
  background: transparent;
  color: var(--bg-page);
  font-family: inherit;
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

.stop-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

@media (min-width: 768px) {
  .stop-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.stop-card {
  padding: 14px;
  border-radius: 18px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-soft);
  cursor: pointer;
}

.stop-card.picked {
  border-color: var(--text-primary);
}

.stop-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.check-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.danger {
  color: #ef4444;
  font-size: 13px;
  white-space: nowrap;
}

.addr {
  margin: 8px 0;
  font-size: 12px;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.stop-foot {
  display: flex;
  gap: 8px;
}

.mini-link {
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  text-decoration: none;
  font-size: 11.5px;
  font-weight: 600;
}
</style>
