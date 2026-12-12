<script setup lang="ts">
import { computed, ref } from "vue";
import PrismaIcon from "./PrismaIcon.vue";
import { rpcBuatSuratOtomatis } from "../services/gasClient";
import { prismaStore } from "../stores/prismaStore";
import {
  cocokCabangAktif,
  formatRpBulat,
  type DebiturRecord
} from "../utils/collectionParser";

const TEMPLATES = [
  { id: "SP I", title: "SP I", sub: "Surat Peringatan 1" },
  { id: "SP II", title: "SP II", sub: "Surat Peringatan 2" },
  { id: "SP III", title: "SP III", sub: "Surat Peringatan 3" },
  { id: "SOMASI", title: "Somasi", sub: "Teguran Hukum" },
  { id: "PANGGILAN", title: "Panggilan", sub: "Undangan Debitur" },
  { id: "BAST AGUNAN", title: "BAST Agunan", sub: "Serah Terima Jaminan" }
];

const query = ref("");
const selectedNorek = ref("");
const jenisSurat = ref("SP I");
const nomorSurat = ref("");
const tanggalSurat = ref(new Date().toISOString().slice(0, 10));
const catatan = ref("");
const isSubmitting = ref(false);
const resultUrl = ref("");
const feedback = ref<{ type: "ok" | "err"; text: string } | null>(null);

const filteredDebitur = computed(() => {
  const cab = prismaStore.selectedCabang || "ALL";
  const q = query.value.trim().toLowerCase();
  const base = prismaStore.collectionItems.filter((d) => cocokCabangAktif(d.cabang, cab));
  if (!q) return base.slice(0, 30);
  return base
    .filter(
      (d) =>
        d.nama.toLowerCase().includes(q) ||
        d.norek.toLowerCase().includes(q) ||
        d.kecamatan.toLowerCase().includes(q)
    )
    .slice(0, 30);
});

const selectedDebitur = computed<DebiturRecord | null>(() => {
  if (!selectedNorek.value) return null;
  return prismaStore.collectionItems.find((d) => d.norek === selectedNorek.value) || null;
});

function pickDebitur(d: DebiturRecord) {
  selectedNorek.value = d.norek;
  resultUrl.value = "";
  feedback.value = null;
}

function extractUrl(res: unknown): string {
  if (typeof res === "string" && res.startsWith("http")) return res;
  if (res && typeof res === "object") {
    const r = res as Record<string, unknown>;
    for (const key of ["url", "docUrl", "link", "fileUrl", "pdfUrl"]) {
      if (typeof r[key] === "string" && String(r[key]).startsWith("http")) {
        return String(r[key]);
      }
    }
  }
  return "";
}

async function generateSurat() {
  feedback.value = null;
  resultUrl.value = "";

  if (!selectedDebitur.value) {
    feedback.value = { type: "err", text: "Pilih debitur terlebih dahulu." };
    return;
  }

  if (prismaStore.session?.isDemo) {
    feedback.value = {
      type: "ok",
      text: `Mode Demo: dokumen ${jenisSurat.value} untuk ${selectedDebitur.value.nama} siap (login live untuk membuat Google Docs otomatis).`
    };
    return;
  }

  isSubmitting.value = true;
  try {
    const d = selectedDebitur.value;
    const debiturObj = {
      norek: d.norek,
      nama: d.nama,
      alamat: d.alamat,
      kelurahan: d.kelurahan,
      kecamatan: d.kecamatan,
      cabang: d.cabang,
      ao: prismaStore.session?.nama || "",
      plafond: d.plafond,
      baki: d.baki,
      tPokok: d.tPokok,
      tBunga: d.tBunga,
      totalTunggakan: d.tPokok + d.tBunga,
      kol: d.kol,
      hp: d.hp
    };
    const dataManual = {
      nomorSurat: nomorSurat.value.trim(),
      tanggalSurat: tanggalSurat.value,
      catatan: catatan.value.trim(),
      pembuat: prismaStore.session?.nama || ""
    };

    const res = await rpcBuatSuratOtomatis(
      debiturObj,
      jenisSurat.value,
      dataManual,
      prismaStore.session?.token
    );

    const url = extractUrl(res);
    if (url) {
      resultUrl.value = url;
      feedback.value = {
        type: "ok",
        text: `Dokumen ${jenisSurat.value} untuk ${d.nama} berhasil dibuat di Google Drive.`
      };
    } else if (res && typeof res === "object" && (res as Record<string, unknown>).status === false) {
      feedback.value = {
        type: "err",
        text: String((res as Record<string, unknown>).pesan || "Gagal membuat surat di server.")
      };
    } else {
      const msg =
        res && typeof res === "object" && (res as Record<string, unknown>).pesan
          ? String((res as Record<string, unknown>).pesan)
          : `Permintaan ${jenisSurat.value} diproses oleh server.`;
      feedback.value = { type: "ok", text: msg };
    }
  } catch (err) {
    feedback.value = {
      type: "err",
      text: err instanceof Error ? err.message : "Gagal terhubung ke DocStudio server."
    };
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <section class="admin-wrap">
    <div class="docstudio-banner">
      <div>
        <div class="ds-eyebrow">DOCSTUDIO • PT BANK BPR JATIM CAB. TULUNGAGUNG (016)</div>
        <h2>Generator Surat Resmi Otomatis</h2>
      </div>
      <span class="ds-badge">Google Docs + Drive Archive</span>
    </div>

    <div class="admin-grid">
      <div class="card">
        <div class="card-title">1. Pilih Debitur</div>
        <input
          v-model="query"
          type="search"
          class="field-input"
          placeholder="Cari nama debitur, nomor rekening, atau kecamatan..."
        />

        <div v-if="filteredDebitur.length === 0" class="empty-box">
          Belum ada data debitur termuat. Lakukan Sinkronisasi DB dari tombol Sync DB di kanan atas.
        </div>

        <div v-else class="deb-list">
          <button
            v-for="d in filteredDebitur"
            :key="d.norek"
            type="button"
            class="deb-item"
            :class="{ active: selectedNorek === d.norek }"
            @click="pickDebitur(d)"
          >
            <div class="deb-main">
              <strong>{{ d.nama }}</strong>
              <span class="deb-meta tabular-num">{{ d.norek }} • Kol {{ d.kol }} • {{ d.kecamatan || d.cabang }}</span>
            </div>
            <div class="deb-baki tabular-num">{{ formatRpBulat(d.baki) }}</div>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">2. Pilih Template &amp; Generate</div>

        <div class="tpl-grid">
          <button
            v-for="t in TEMPLATES"
            :key="t.id"
            type="button"
            class="tpl-tile"
            :class="{ active: jenisSurat === t.id }"
            @click="jenisSurat = t.id"
          >
            <PrismaIcon name="administrasi" :size="15" />
            <strong>{{ t.title }}</strong>
            <span>{{ t.sub }}</span>
          </button>
        </div>

        <div v-if="selectedDebitur" class="selected-banner">
          <strong>{{ selectedDebitur.nama }}</strong>
          <div class="sub tabular-num">
            {{ selectedDebitur.norek }} • Baki {{ formatRpBulat(selectedDebitur.baki) }} • Tunggakan
            {{ formatRpBulat(selectedDebitur.tPokok + selectedDebitur.tBunga) }}
          </div>
        </div>
        <div v-else class="selected-banner muted">
          Pilih salah satu debitur di sebelah kiri terlebih dahulu.
        </div>

        <form class="doc-form" @submit.prevent="generateSurat">
          <div class="field-row">
            <label class="field-group">
              <span>Nomor Surat (Opsional)</span>
              <input
                v-model="nomorSurat"
                type="text"
                class="field-input"
                placeholder="Kosongkan untuk penomoran otomatis"
              />
            </label>
            <label class="field-group">
              <span>Tanggal Surat</span>
              <input v-model="tanggalSurat" type="date" class="field-input" />
            </label>
          </div>

          <label class="field-group">
            <span>Catatan Tambahan (Opsional)</span>
            <textarea
              v-model="catatan"
              rows="2"
              class="field-input"
              placeholder="Contoh: Batas penyelesaian 7 hari kerja, keterangan agunan, dll."
            />
          </label>

          <button type="submit" class="btn-primary" :disabled="isSubmitting || !selectedDebitur">
            {{ isSubmitting ? "Membuat Dokumen di Google Drive..." : `Buat ${jenisSurat} Otomatis` }}
          </button>
        </form>

        <div v-if="feedback" class="feedback" :class="feedback.type">
          <div>{{ feedback.text }}</div>
          <a
            v-if="resultUrl"
            :href="resultUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="doc-link"
          >
            Buka Dokumen di Google Docs ↗
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.admin-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.docstudio-banner {
  padding: 16px 18px;
  border-radius: 18px;
  background: var(--bg-hero-card);
  color: var(--text-hero-primary);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.ds-eyebrow {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.09em;
  color: var(--text-hero-muted);
}

.docstudio-banner h2 {
  margin: 3px 0 0;
  font-size: 16px;
  font-weight: 700;
}

.ds-badge {
  padding: 5px 11px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--text-hero-primary) 12%, transparent);
  font-size: 11px;
  font-weight: 600;
}

.admin-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 900px) {
  .admin-grid {
    grid-template-columns: 1fr 1.2fr;
    align-items: start;
  }
}

.card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 18px;
  padding: 16px;
  box-shadow: var(--shadow-soft);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.card-title {
  font-size: 14px;
  font-weight: 700;
}

.tpl-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

@media (min-width: 600px) {
  .tpl-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.tpl-tile {
  padding: 10px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 3px;
  cursor: pointer;
}

.tpl-tile strong {
  font-size: 12.5px;
}

.tpl-tile span {
  font-size: 10.5px;
  color: var(--text-secondary);
}

.tpl-tile.active {
  background: var(--text-primary);
  color: var(--bg-page);
  border-color: var(--text-primary);
}

.tpl-tile.active span {
  color: color-mix(in srgb, var(--bg-page) 72%, transparent);
}

.field-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
}

.deb-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 430px;
  overflow-y: auto;
}

.deb-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  text-align: left;
  font-family: inherit;
  cursor: pointer;
}

.deb-item.active {
  background: var(--text-primary);
  color: var(--bg-page);
  border-color: var(--text-primary);
}

.deb-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.deb-main strong {
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.deb-meta {
  font-size: 11px;
  opacity: 0.75;
}

.deb-baki {
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}

.empty-box {
  padding: 20px 14px;
  border-radius: 12px;
  background: var(--bg-surface-soft);
  color: var(--text-secondary);
  font-size: 13px;
  text-align: center;
}

.selected-banner {
  padding: 11px 12px;
  border-radius: 12px;
  background: var(--bg-surface-soft);
  border: 1px solid var(--border-hairline);
  font-size: 13px;
}

.selected-banner.muted {
  color: var(--text-secondary);
}

.sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--text-secondary);
}

.doc-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.field-row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

@media (min-width: 600px) {
  .field-row {
    grid-template-columns: 1fr 1fr;
  }
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.btn-primary {
  padding: 11px 16px;
  border-radius: 12px;
  border: none;
  background: var(--text-primary);
  color: var(--bg-page);
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.feedback {
  padding: 12px;
  border-radius: 12px;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.feedback.ok {
  background: color-mix(in srgb, #22c55e 14%, transparent);
  border: 1px solid color-mix(in srgb, #22c55e 35%, transparent);
}

.feedback.err {
  background: color-mix(in srgb, #ef4444 14%, transparent);
  border: 1px solid color-mix(in srgb, #ef4444 35%, transparent);
}

.doc-link {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 7px 12px;
  border-radius: 9px;
  background: var(--text-primary);
  color: var(--bg-page);
  text-decoration: none;
  font-size: 12.5px;
  font-weight: 600;
}
</style>
