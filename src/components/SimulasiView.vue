<script setup lang="ts">
import { computed, ref } from "vue";
import { formatRpBulat } from "../utils/collectionParser";

const props = defineProps<{
  mode: "simulasi" | "restrukturisasi";
}>();

const plafond = ref(50_000_000);
const tenorBulan = ref(24);
const bungaTahunan = ref(12);
const metode = ref<"FLAT" | "ANUITAS" | "EFEKTIF">("FLAT");
const graceBulan = ref(0);

const presets = [
  { label: "10 Jt", val: 10_000_000 },
  { label: "25 Jt", val: 25_000_000 },
  { label: "50 Jt", val: 50_000_000 },
  { label: "100 Jt", val: 100_000_000 },
  { label: "250 Jt", val: 250_000_000 }
];

const hasil = computed(() => {
  const P = Math.max(0, Number(plafond.value) || 0);
  const n = Math.max(1, Math.min(240, Math.round(Number(tenorBulan.value) || 12)));
  const rTahunan = Math.max(0, Number(bungaTahunan.value) || 0) / 100;
  const rBln = rTahunan / 12;
  const grace =
    props.mode === "restrukturisasi"
      ? Math.max(0, Math.min(n - 1, Math.round(Number(graceBulan.value) || 0)))
      : 0;
  const nAktif = Math.max(1, n - grace);

  const jadwal: { bln: number; pokok: number; bunga: number; total: number; sisa: number }[] = [];
  let sisa = P;
  let totalBunga = 0;

  const anuitasPmt =
    rBln > 0 ? (P * rBln) / (1 - Math.pow(1 + rBln, -nAktif)) : P / nAktif;

  for (let i = 1; i <= n; i++) {
    let pokok = 0;
    let bunga = 0;

    if (i <= grace) {
      pokok = 0;
      bunga = sisa * rBln;
    } else if (metode.value === "FLAT") {
      pokok = P / nAktif;
      bunga = P * rBln;
    } else if (metode.value === "ANUITAS") {
      bunga = sisa * rBln;
      pokok = Math.min(sisa, Math.max(0, anuitasPmt - bunga));
    } else {
      pokok = P / nAktif;
      bunga = sisa * rBln;
    }

    sisa = Math.max(0, sisa - pokok);
    totalBunga += bunga;
    jadwal.push({ bln: i, pokok, bunga, total: pokok + bunga, sisa });
  }

  return {
    angsuranPertama: jadwal[grace]?.total || jadwal[0]?.total || 0,
    totalBunga,
    totalBayar: P + totalBunga,
    jadwal
  };
});
</script>

<template>
  <section class="sim-wrap">
    <div class="sim-grid">
      <!-- Panel Input V264 -->
      <div class="sim-card">
        <div class="card-head">
          <h2>{{ mode === "restrukturisasi" ? "Parameter Restrukturisasi" : "Parameter Simulasi Kredit" }}</h2>
          <div class="method-pills">
            <button
              v-for="m in (['FLAT', 'ANUITAS', 'EFEKTIF'] as const)"
              :key="m"
              type="button"
              class="m-pill"
              :class="{ active: metode === m }"
              @click="metode = m"
            >
              {{ m === "EFEKTIF" ? "Efektif" : m === "ANUITAS" ? "Anuitas" : "Flat" }}
            </button>
          </div>
        </div>

        <div class="preset-row">
          <button
            v-for="p in presets"
            :key="p.val"
            type="button"
            class="preset-chip tabular-num"
            :class="{ active: plafond === p.val }"
            @click="plafond = p.val"
          >
            {{ p.label }}
          </button>
        </div>

        <div class="form-grid">
          <label class="field">
            <span>{{ mode === "restrukturisasi" ? "Sisa Baki Debet (Rp)" : "Plafond Kredit (Rp)" }}</span>
            <input v-model.number="plafond" type="number" min="1000000" step="1000000" />
          </label>

          <label class="field">
            <span>Jangka Waktu (Bulan)</span>
            <input v-model.number="tenorBulan" type="number" min="1" max="240" />
          </label>

          <label class="field">
            <span>Suku Bunga (% / Tahun)</span>
            <input v-model.number="bungaTahunan" type="number" min="0" max="60" step="0.25" />
          </label>

          <label v-if="mode === 'restrukturisasi'" class="field">
            <span>Grace Period Pokok (Bulan)</span>
            <input v-model.number="graceBulan" type="number" min="0" :max="Math.max(0, tenorBulan - 1)" />
          </label>
        </div>
      </div>

      <!-- Ringkasan Inverted khas V264 -->
      <div class="summary-card tabular-num">
        <div class="sum-eyebrow">ESTIMASI ANGSURAN • {{ metode }}</div>
        <div class="sum-hero">{{ formatRpBulat(hasil.angsuranPertama) }}</div>
        <div class="sum-sub">per bulan ({{ tenorBulan }} bulan)</div>

        <div class="sum-divider" />

        <div class="sum-rows">
          <div class="sum-row">
            <span>Plafond / Pokok</span>
            <strong>{{ formatRpBulat(plafond) }}</strong>
          </div>
          <div class="sum-row">
            <span>Total Bunga</span>
            <strong>{{ formatRpBulat(hasil.totalBunga) }}</strong>
          </div>
          <div class="sum-row">
            <span>Total Pengembalian</span>
            <strong>{{ formatRpBulat(hasil.totalBayar) }}</strong>
          </div>
        </div>
      </div>
    </div>

    <!-- Tabel Jadwal Angsuran -->
    <div class="table-card">
      <div class="table-head">
        <h3>Jadwal Angsuran ({{ hasil.jadwal.length }} Bulan)</h3>
      </div>
      <div class="table-scroll">
        <table class="sched-table tabular-num">
          <thead>
            <tr>
              <th>Bln</th>
              <th class="num">Angsuran Pokok</th>
              <th class="num">Angsuran Bunga</th>
              <th class="num">Total Angsuran</th>
              <th class="num">Sisa Baki Debet</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in hasil.jadwal" :key="row.bln">
              <td>{{ row.bln }}</td>
              <td class="num">{{ formatRpBulat(row.pokok) }}</td>
              <td class="num">{{ formatRpBulat(row.bunga) }}</td>
              <td class="num bold">{{ formatRpBulat(row.total) }}</td>
              <td class="num muted">{{ formatRpBulat(row.sisa) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

<style scoped>
.sim-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sim-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 900px) {
  .sim-grid {
    grid-template-columns: 1.35fr 0.9fr;
  }
}

.sim-card,
.table-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 18px;
  box-shadow: var(--shadow-soft);
}

.sim-card {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.card-head h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.method-pills {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  border: 1px solid var(--border-hairline);
  gap: 2px;
}

.m-pill {
  padding: 5px 12px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.m-pill.active {
  background: var(--text-primary);
  color: var(--bg-page);
}

.preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.preset-chip {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.preset-chip.active {
  background: var(--text-primary);
  color: var(--bg-page);
  border-color: var(--text-primary);
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

@media (min-width: 600px) {
  .form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.field input {
  height: 40px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13.5px;
}

.summary-card {
  padding: 20px;
  border-radius: 18px;
  background: var(--bg-hero-card);
  color: var(--text-hero-primary);
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.sum-eyebrow {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--text-hero-muted);
  margin-bottom: 6px;
}

.sum-hero {
  font-size: clamp(24px, 4vw, 32px);
  font-weight: 800;
  letter-spacing: -0.03em;
}

.sum-sub {
  font-size: 12px;
  color: var(--text-hero-muted);
  margin-top: 2px;
}

.sum-divider {
  height: 1px;
  background: color-mix(in srgb, var(--text-hero-muted) 25%, transparent);
  margin: 16px 0;
}

.sum-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12.5px;
}

.sum-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.sum-row span {
  color: var(--text-hero-muted);
}

.table-card {
  overflow: hidden;
}

.table-head {
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-hairline);
}

.table-head h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}

.table-scroll {
  max-height: 420px;
  overflow: auto;
}

.sched-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.sched-table th {
  position: sticky;
  top: 0;
  padding: 10px 14px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  color: var(--text-secondary);
  background: var(--bg-surface-soft);
  border-bottom: 1px solid var(--border-hairline);
}

.sched-table td {
  padding: 9px 14px;
  border-bottom: 1px solid var(--border-hairline);
}

.sched-table th.num,
.sched-table td.num {
  text-align: right;
  white-space: nowrap;
}

.bold {
  font-weight: 700;
}

.muted {
  color: var(--text-secondary);
}
</style>
