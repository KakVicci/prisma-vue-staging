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

const hasil = computed(() => {
  const P = Math.max(0, Number(plafond.value) || 0);
  const n = Math.max(1, Math.min(240, Math.round(Number(tenorBulan.value) || 12)));
  const rTahunan = Math.max(0, Number(bungaTahunan.value) || 0) / 100;
  const rBln = rTahunan / 12;
  const grace = props.mode === "restrukturisasi" ? Math.max(0, Math.min(n - 1, Math.round(Number(graceBulan.value) || 0))) : 0;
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
    <div class="sim-card">
      <h2>{{ mode === "restrukturisasi" ? "Simulasi Restrukturisasi Kredit" : "Kalkulator Simulasi Kredit" }}</h2>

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

        <label class="field">
          <span>Metode Perhitungan</span>
          <select v-model="metode">
            <option value="FLAT">Flat</option>
            <option value="ANUITAS">Anuitas</option>
            <option value="EFEKTIF">Efektif / Sliding</option>
          </select>
        </label>

        <label v-if="mode === 'restrukturisasi'" class="field">
          <span>Grace Period Pokok (Bulan)</span>
          <input v-model.number="graceBulan" type="number" min="0" :max="Math.max(0, tenorBulan - 1)" />
        </label>
      </div>

      <div class="summary-grid tabular-num">
        <div class="sum-box primary">
          <span>Angsuran per Bulan</span>
          <strong>{{ formatRpBulat(hasil.angsuranPertama) }}</strong>
        </div>
        <div class="sum-box">
          <span>Total Bunga</span>
          <strong>{{ formatRpBulat(hasil.totalBunga) }}</strong>
        </div>
        <div class="sum-box">
          <span>Total Pengembalian</span>
          <strong>{{ formatRpBulat(hasil.totalBayar) }}</strong>
        </div>
      </div>
    </div>

    <div class="table-card">
      <table class="sched-table tabular-num">
        <thead>
          <tr>
            <th>Bln</th>
            <th class="num">Pokok</th>
            <th class="num">Bunga</th>
            <th class="num">Total Angsuran</th>
            <th class="num">Sisa Baki</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in hasil.jadwal.slice(0, 60)" :key="r.bln">
            <td>{{ r.bln }}</td>
            <td class="num">{{ formatRpBulat(r.pokok) }}</td>
            <td class="num">{{ formatRpBulat(r.bunga) }}</td>
            <td class="num"><strong>{{ formatRpBulat(r.total) }}</strong></td>
            <td class="num">{{ formatRpBulat(r.sisa) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.sim-card {
  padding: 20px;
  border-radius: 20px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  margin-bottom: 14px;
}

.sim-card h2 {
  margin: 0 0 14px;
  font-size: 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
  margin-bottom: 16px;
}

@media (min-width: 640px) {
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

.field input,
.field select {
  height: 40px;
  padding: 0 12px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13.5px;
}

.summary-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}

@media (min-width: 640px) {
  .summary-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.sum-box {
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
}

.sum-box.primary {
  background: var(--text-primary);
  color: var(--bg-page);
}

.sum-box span {
  display: block;
  font-size: 11px;
  opacity: 0.78;
  margin-bottom: 3px;
}

.sum-box strong {
  font-size: 16px;
}

.table-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 18px;
  overflow-x: auto;
}

.sched-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.sched-table th,
.sched-table td {
  padding: 9px 12px;
  border-bottom: 1px solid var(--border-hairline);
  white-space: nowrap;
}

.sched-table th {
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--bg-surface-soft);
  text-align: left;
}

.sched-table .num {
  text-align: right;
}
</style>
