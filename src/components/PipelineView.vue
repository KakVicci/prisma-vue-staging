<script setup lang="ts">
import { computed, ref } from "vue";
import KpiSwipeStrip, { type KpiSwipeItem } from "./KpiSwipeStrip.vue";
import PrismaIcon from "./PrismaIcon.vue";
import { prismaStore } from "../stores/prismaStore";
import {
  getCurrentBulanTahun,
  rpcGetDataPipeline,
  rpcUpdateKolomPipeline
} from "../services/gasClient";
import { formatRpRingkas, parseAngkaId } from "../utils/collectionParser";

interface PipeCard {
  id: string;
  nama: string;
  plafond: number;
  colId: string;
  ao: string;
  cabang: string;
  statusBadge: string;
  tanggal: string;
}

const modePipe = ref<"KREDIT" | "RESTRUKTURISASI">("KREDIT");
const bulan = ref(getCurrentBulanTahun());
const loading = ref(false);
const toastMsg = ref("");

const stages = computed(() =>
  modePipe.value === "RESTRUKTURISASI"
    ? [
        { id: "col-1", title: "01 Permohonan Restruk", accent: "#64748b" },
        { id: "col-2", title: "02 Analisa & Komite", accent: "#f59e0b" },
        { id: "col-3", title: "03 Direalisasi (Akad)", accent: "#22c55e" },
        { id: "col-4", title: "04 Ditolak / Batal", accent: "#ef4444" }
      ]
    : [
        { id: "col-1", title: "01 Pengajuan", accent: "#64748b" },
        { id: "col-2", title: "02 Survey & 5C", accent: "#f59e0b" },
        { id: "col-3", title: "03 Direalisasi", accent: "#22c55e" },
        { id: "col-4", title: "04 Ditolak", accent: "#ef4444" }
      ]
);

const cards = computed<PipeCard[]>(() =>
  prismaStore.pipelineItems.map((raw, idx) => {
    const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    return {
      id: String(r.id || `pipe_${idx}`),
      nama: String(r.nama || r.debitur || r.nasabah || "Prospek Tanpa Nama"),
      plafond: parseAngkaId(r.plafond ?? r.nominal ?? r.nilai),
      colId: String(r.colId || r.kolom || "col-1"),
      ao: String(r.ao || r.petugas || "-"),
      cabang: String(r.cabang || r.kodeCabang || "-"),
      statusBadge: String(r.statusBadge || r.status || "Prospek"),
      tanggal: String(r.tanggal || r.tglInput || "-")
    };
  })
);

const byStage = computed(() => {
  const map: Record<string, PipeCard[]> = {
    "col-1": [],
    "col-2": [],
    "col-3": [],
    "col-4": []
  };
  for (const c of cards.value) {
    const key = map[c.colId] ? c.colId : "col-1";
    map[key].push(c);
  }
  return map;
});

function stageSum(colId: string): number {
  return (byStage.value[colId] || []).reduce((acc, item) => acc + item.plafond, 0);
}

const kpiItems = computed<KpiSwipeItem[]>(() => {
  const sum = (list: PipeCard[]) => list.reduce((a, b) => a + b.plafond, 0);
  const c1 = byStage.value["col-1"];
  const c2 = byStage.value["col-2"];
  const c3 = byStage.value["col-3"];
  return [
    { id: "tot", label: "Total Berkas Pipeline", value: `${cards.value.length} Berkas`, sub: formatRpRingkas(sum(cards.value)) },
    { id: "c1", label: stages.value[0].title, value: `${c1.length} Berkas`, sub: formatRpRingkas(sum(c1)) },
    { id: "c2", label: stages.value[1].title, value: `${c2.length} Berkas`, sub: formatRpRingkas(sum(c2)), tone: "warn" },
    { id: "c3", label: stages.value[2].title, value: `${c3.length} Berkas`, sub: formatRpRingkas(sum(c3)), tone: "good" }
  ];
});

async function muatUlangPipeline() {
  if (prismaStore.session?.isDemo) return;
  loading.value = true;
  toastMsg.value = "";
  try {
    const res = await rpcGetDataPipeline(bulan.value, modePipe.value, prismaStore.session?.token);
    if (Array.isArray(res)) {
      prismaStore.pipelineItems = res;
    }
  } catch (err) {
    toastMsg.value = err instanceof Error ? err.message : "Gagal memuat pipeline.";
  } finally {
    loading.value = false;
  }
}

async function pindahTahap(card: PipeCard, targetColId: string) {
  const idx = prismaStore.pipelineItems.findIndex((raw) => {
    const r = raw as Record<string, unknown>;
    return String(r?.id) === card.id;
  });
  if (idx >= 0) {
    const next = { ...(prismaStore.pipelineItems[idx] as Record<string, unknown>), colId: targetColId };
    prismaStore.pipelineItems.splice(idx, 1, next);
  }
  const targetName = stages.value.find((s) => s.id === targetColId)?.title || targetColId;
  toastMsg.value = `${card.nama} dipindah ke ${targetName}.`;

  if (!prismaStore.session?.isDemo) {
    try {
      await rpcUpdateKolomPipeline(card.id, targetColId, modePipe.value, prismaStore.session?.token);
    } catch (err) {
      toastMsg.value = err instanceof Error ? err.message : "Gagal sinkron tahap ke server.";
    }
  }
}
</script>

<template>
  <section class="pipe-wrap">
    <div class="pipe-toolbar">
      <div class="mode-tabs">
        <button
          type="button"
          class="mode-btn"
          :class="{ active: modePipe === 'KREDIT' }"
          @click="modePipe = 'KREDIT'; muatUlangPipeline()"
        >
          Pipeline Kredit
        </button>
        <button
          type="button"
          class="mode-btn"
          :class="{ active: modePipe === 'RESTRUKTURISASI' }"
          @click="modePipe = 'RESTRUKTURISASI'; muatUlangPipeline()"
        >
          Restrukturisasi
        </button>
      </div>

      <div class="right-controls">
        <input v-model="bulan" type="month" aria-label="Pilih bulan pipeline" @change="muatUlangPipeline" />
        <button type="button" class="btn-reload" :disabled="loading" @click="muatUlangPipeline">
          <PrismaIcon name="sync" :size="14" :class="{ spin: loading }" />
          <span>{{ loading ? "Memuat..." : "Muat Ulang" }}</span>
        </button>
      </div>
    </div>

    <p v-if="toastMsg" class="toast-bar">{{ toastMsg }}</p>

    <KpiSwipeStrip :items="kpiItems" />

    <div class="kanban-grid">
      <div v-for="(stage, sIdx) in stages" :key="stage.id" class="kanban-col">
        <header class="col-head" :style="{ borderTopColor: stage.accent }">
          <div>
            <h3>{{ stage.title }}</h3>
            <span class="col-sum tabular-num">{{ formatRpRingkas(stageSum(stage.id)) }}</span>
          </div>
          <span class="col-count tabular-num">{{ byStage[stage.id].length }}</span>
        </header>

        <div class="col-body">
          <div v-if="byStage[stage.id].length === 0" class="col-empty">Belum ada berkas.</div>

          <article v-for="card in byStage[stage.id]" :key="card.id" class="pipe-card">
            <div class="card-top">
              <strong>{{ card.nama }}</strong>
              <span class="badge-pill">{{ card.statusBadge }}</span>
            </div>
            <div class="card-val tabular-num">{{ formatRpRingkas(card.plafond) }}</div>
            <div class="card-meta tabular-num">
              <span>AO: {{ card.ao }}</span>
              <span>{{ card.tanggal }}</span>
            </div>

            <div class="step-dock">
              <button
                v-if="sIdx > 0"
                type="button"
                class="step-btn"
                @click="pindahTahap(card, stages[sIdx - 1].id)"
              >
                ← Mundur
              </button>
              <button
                v-if="sIdx < 2"
                type="button"
                class="step-btn primary"
                @click="pindahTahap(card, stages[sIdx + 1].id)"
              >
                Lanjut →
              </button>
              <button
                v-if="stage.id !== 'col-4'"
                type="button"
                class="step-btn danger"
                @click="pindahTahap(card, 'col-4')"
              >
                Tolak
              </button>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pipe-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}

.mode-tabs {
  display: inline-flex;
  padding: 4px;
  border-radius: 999px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-soft);
}

.mode-btn {
  height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.mode-btn.active {
  background: var(--text-primary);
  color: var(--bg-page);
}

.right-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.right-controls input {
  height: 36px;
  padding: 0 11px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12.5px;
}

.btn-reload {
  height: 36px;
  padding: 0 13px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.toast-bar {
  margin: 0 0 12px;
  padding: 9px 13px;
  border-radius: 12px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  font-size: 12.5px;
}

.kanban-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

@media (min-width: 900px) {
  .kanban-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: start;
  }
}

.kanban-col {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 18px;
  box-shadow: var(--shadow-soft);
  overflow: hidden;
}

.col-head {
  padding: 13px 14px;
  border-top: 3px solid var(--text-primary);
  border-bottom: 1px solid var(--border-hairline);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.col-head h3 {
  margin: 0;
  font-size: 12.5px;
  font-weight: 700;
}

.col-sum {
  font-size: 11px;
  color: var(--text-secondary);
}

.col-count {
  min-width: 24px;
  height: 24px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.col-body {
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.col-empty {
  padding: 20px 8px;
  text-align: center;
  font-size: 12px;
  color: var(--text-secondary);
}

.pipe-card {
  padding: 12px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
  font-size: 13px;
}

.badge-pill {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.card-val {
  font-size: 14px;
  font-weight: 800;
}

.card-meta {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-secondary);
}

.step-dock {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 4px;
}

.step-btn {
  flex: 1;
  padding: 5px 8px;
  border-radius: 8px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.step-btn.primary {
  background: var(--text-primary);
  color: var(--bg-page);
  border-color: var(--text-primary);
}

.step-btn.danger {
  color: #dc2626;
}
</style>
