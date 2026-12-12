<script setup lang="ts">
import { computed, ref } from "vue";
import { prismaStore } from "../stores/prismaStore";
import { rpcCatatLogTagihan } from "../services/gasClient";
import {
  evaluasiPokokDebitur,
  formatWaNumber,
  getRiwayatSurat,
  getRiwayatTindakLanjut
} from "../utils/collectionLogs";
import { formatRpBulat, type DebiturRecord } from "../utils/collectionParser";

const props = defineProps<{
  debitur: DebiturRecord | null;
}>();

const emit = defineEmits<{
  (e: "close"): void;
}>();

const jenisBaru = ref("KUNJUNGAN");
const ketBaru = ref("");
const saving = ref(false);
const saveFeedback = ref("");

const evalPokok = computed(() => (props.debitur ? evaluasiPokokDebitur(props.debitur) : null));

const riwayatSurat = computed(() =>
  props.debitur ? getRiwayatSurat(prismaStore.logTagihMap, props.debitur.norek) : []
);

const riwayatTindakLanjut = computed(() =>
  props.debitur ? getRiwayatTindakLanjut(prismaStore.logTagihMap, props.debitur.norek) : []
);

const waHref = computed(() => {
  if (!props.debitur) return "";
  const num = formatWaNumber(props.debitur.hp);
  return num ? `https://wa.me/${num}` : "";
});

const mapsHref = computed(() => {
  if (!props.debitur) return "";
  const q = [props.debitur.alamat, props.debitur.kelurahan, props.debitur.kecamatan]
    .filter(Boolean)
    .join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : "";
});

async function simpanLog() {
  if (!props.debitur || !ketBaru.value.trim()) return;
  saving.value = true;
  saveFeedback.value = "";
  const now = new Date();
  const waktuIndo = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
  const payload = {
    id: `log_${Date.now()}`,
    waktu: waktuIndo,
    norek: props.debitur.norek,
    nama: props.debitur.nama,
    cabang: props.debitur.cabang,
    jenis: jenisBaru.value,
    keterangan: ketBaru.value.trim(),
    petugas: prismaStore.session?.nama || "Petugas"
  };

  try {
    if (!prismaStore.session?.isDemo) {
      await rpcCatatLogTagihan(payload, prismaStore.session?.token);
    }
    const key = props.debitur.norek.trim().toUpperCase();
    const existing = Array.isArray(prismaStore.logTagihMap[key])
      ? [...(prismaStore.logTagihMap[key] as unknown[])]
      : [];
    existing.unshift(payload);
    prismaStore.logTagihMap[key] = existing;
    ketBaru.value = "";
    saveFeedback.value = "Tindak lanjut tersimpan.";
  } catch (err) {
    saveFeedback.value = err instanceof Error ? err.message : "Gagal menyimpan log.";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div
    v-if="debitur"
    class="modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="Detail Debitur"
    @click.self="emit('close')"
  >
    <article class="detail-sheet">
      <header class="sheet-head">
        <div class="title-col">
          <h3>{{ debitur.nama }}</h3>
          <div class="id-line tabular-num">
            <span>ID:</span>
            <strong>{{ debitur.norek }}</strong>
            <span>•</span>
            <span>{{ debitur.cabang }}</span>
          </div>
        </div>
        <button type="button" class="close-btn" aria-label="Tutup" @click="emit('close')">✕</button>
      </header>

      <div class="pill-strip">
        <span class="kol-pill" :class="debitur.kategori.toLowerCase()">
          Kol {{ debitur.kol || debitur.kategori }}
          <template v-if="debitur.kolKkr"> ({{ debitur.kolKkr }})</template>
        </span>

        <span
          v-if="evalPokok"
          class="lapis-pill"
          :class="{ ok: evalPokok.terbayar }"
          :title="evalPokok.alasan"
        >
          {{
            evalPokok.terbayar
              ? `Pokok Terbayar (Lapis ${evalPokok.lapis})`
              : "Pokok Belum Terbayar"
          }}
        </span>
      </div>

      <div class="metric-grid tabular-num">
        <div class="metric-box">
          <span>Baki Debet</span>
          <strong>{{ formatRpBulat(debitur.baki) }}</strong>
        </div>
        <div class="metric-box">
          <span>Plafond</span>
          <strong>{{ formatRpBulat(debitur.plafond) }}</strong>
        </div>
        <div class="metric-box">
          <span>Tunggakan Pokok</span>
          <strong :class="{ danger: debitur.tPokok > 0 }">{{ formatRpBulat(debitur.tPokok) }}</strong>
        </div>
        <div class="metric-box">
          <span>Tunggakan Bunga</span>
          <strong :class="{ danger: debitur.tBunga > 0 }">{{ formatRpBulat(debitur.tBunga) }}</strong>
        </div>
      </div>

      <div class="info-block">
        <div class="info-label">Alamat &amp; Wilayah</div>
        <p class="addr-text">
          {{ [debitur.alamat, debitur.kelurahan, debitur.kecamatan].filter(Boolean).join(", ") || "-" }}
        </p>
        <div class="date-meta tabular-num">
          <span>Mulai: {{ debitur.tglMulai || "-" }}</span>
          <span>Jatuh Tempo: {{ debitur.tglJt || debitur.tglSampai || "-" }}</span>
        </div>

        <div class="quick-actions">
          <a v-if="waHref" :href="waHref" target="_blank" rel="noopener" class="act-btn">WhatsApp</a>
          <a v-if="debitur.hp" :href="`tel:${debitur.hp}`" class="act-btn">Telepon</a>
          <a v-if="mapsHref" :href="mapsHref" target="_blank" rel="noopener" class="act-btn">Google Maps</a>
        </div>
      </div>

      <!-- Riwayat Surat (Terpisah 100% dari Riwayat Tindak Lanjut) -->
      <section class="history-section">
        <div class="sec-head">
          <h4>Riwayat Surat</h4>
          <span class="count-pill tabular-num">{{ riwayatSurat.length }}</span>
        </div>
        <div v-if="riwayatSurat.length === 0" class="muted-empty">Belum ada catatan surat (SP/Somasi/Panggilan).</div>
        <ul v-else class="log-list">
          <li v-for="s in riwayatSurat" :key="s.id" class="log-item">
            <span class="surat-pill">{{ s.jenis }}</span>
            <div class="log-body">
              <div class="log-meta tabular-num">{{ s.waktu }} • {{ s.petugas }}</div>
              <div class="log-ket">{{ s.keterangan }}</div>
            </div>
          </li>
        </ul>
      </section>

      <!-- Riwayat Tindak Lanjut (Bebas Log Surat) -->
      <section class="history-section">
        <div class="sec-head">
          <h4>Riwayat Tindak Lanjut</h4>
          <span class="count-pill tabular-num">{{ riwayatTindakLanjut.length }}</span>
        </div>
        <div v-if="riwayatTindakLanjut.length === 0" class="muted-empty">Belum ada riwayat kunjungan/telepon/WA.</div>
        <ul v-else class="log-list">
          <li v-for="t in riwayatTindakLanjut" :key="t.id" class="log-item">
            <span class="tl-pill">{{ t.jenis }}</span>
            <div class="log-body">
              <div class="log-meta tabular-num">{{ t.waktu }} • {{ t.petugas }}</div>
              <div class="log-ket">{{ t.keterangan }}</div>
            </div>
          </li>
        </ul>
      </section>

      <!-- Form Catat Tindak Lanjut Cepat -->
      <form class="log-form" @submit.prevent="simpanLog">
        <div class="form-row">
          <select v-model="jenisBaru" aria-label="Jenis tindak lanjut">
            <option value="KUNJUNGAN">Kunjungan</option>
            <option value="TELEPON">Telepon</option>
            <option value="WA">WhatsApp</option>
            <option value="JANJI">Janji Bayar</option>
          </select>
          <input
            v-model="ketBaru"
            type="text"
            placeholder="Catat hasil tindak lanjut..."
            required
          />
          <button type="submit" class="btn-save" :disabled="saving">
            {{ saving ? "..." : "Simpan" }}
          </button>
        </div>
        <p v-if="saveFeedback" class="feedback-msg">{{ saveFeedback }}</p>
      </form>
    </article>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 65;
  background: rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  padding: 14px;
}

.detail-sheet {
  width: 100%;
  max-width: 560px;
  max-height: 88dvh;
  overflow-y: auto;
  border-radius: 22px;
  padding: 20px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-float);
}

.sheet-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.title-col h3 {
  margin: 0 0 4px;
  font-size: 17px;
  line-height: 1.3;
}

.id-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--text-secondary);
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: transparent;
  color: var(--text-primary);
  cursor: pointer;
  flex-shrink: 0;
}

.pill-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.kol-pill,
.lapis-pill {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
}

.kol-pill.lancar {
  background: rgba(34, 197, 94, 0.16);
  color: #22c55e;
}

.kol-pill.dpk {
  background: rgba(245, 158, 11, 0.16);
  color: #f59e0b;
}

.kol-pill.kl,
.kol-pill.diragukan,
.kol-pill.macet {
  background: rgba(239, 68, 68, 0.16);
  color: #ef4444;
}

.lapis-pill {
  background: var(--bg-surface-soft);
  color: var(--text-secondary);
}

.lapis-pill.ok {
  background: rgba(34, 197, 94, 0.16);
  color: #22c55e;
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 14px;
}

.metric-box {
  padding: 10px 12px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
}

.metric-box span {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
  margin-bottom: 2px;
}

.metric-box strong {
  font-size: 13.5px;
}

.metric-box strong.danger {
  color: #ef4444;
}

.info-block {
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  margin-bottom: 14px;
}

.info-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.addr-text {
  margin: 0 0 8px;
  font-size: 13px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.date-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  font-size: 11.5px;
  color: var(--text-secondary);
  margin-bottom: 10px;
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.act-btn {
  padding: 6px 12px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  text-decoration: none;
  font-size: 12px;
  font-weight: 600;
}

.history-section {
  margin-bottom: 14px;
}

.sec-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.sec-head h4 {
  margin: 0;
  font-size: 13px;
}

.count-pill {
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11px;
  font-weight: 700;
}

.muted-empty {
  font-size: 12.5px;
  color: var(--text-secondary);
}

.log-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.log-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  border-radius: 12px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
}

.surat-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.2);
  color: #f59e0b;
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
}

.tl-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  color: var(--text-primary);
  font-size: 10.5px;
  font-weight: 700;
  white-space: nowrap;
}

.log-body {
  min-width: 0;
  flex: 1;
}

.log-meta {
  font-size: 11px;
  color: var(--text-secondary);
}

.log-ket {
  font-size: 12.5px;
  margin-top: 2px;
  overflow-wrap: anywhere;
}

.log-form {
  padding-top: 10px;
  border-top: 1px solid var(--border-hairline);
}

.form-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.form-row select,
.form-row input {
  height: 38px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12.5px;
}

.form-row input {
  flex: 1 1 160px;
}

.btn-save {
  height: 38px;
  padding: 0 14px;
  border-radius: 10px;
  border: none;
  background: var(--text-primary);
  color: var(--bg-page);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.feedback-msg {
  margin: 6px 0 0;
  font-size: 12px;
  color: #22c55e;
}
</style>
