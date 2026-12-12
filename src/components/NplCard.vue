<script setup lang="ts">
import { computed } from "vue";
import type { KolektibilitasRow } from "../types/prisma";

const props = defineProps<{
  nplGross: number;
  rrVal: number;
  larVal: number;
  rows: KolektibilitasRow[];
}>();

const healthStatus = computed(() => {
  if (props.nplGross <= 3) return { label: "Zona Sehat", cls: "good" };
  if (props.nplGross <= 5) return { label: "Waspada (<5%)", cls: "warn" };
  return { label: "Di Atas 5%", cls: "danger" };
});

const ringData = computed(() => {
  const lancar = props.rows[0]?.persen || 0;
  const dpk = props.rows[1]?.persen || 0;
  const npl = props.nplGross || 0;
  const ring = (r: number, pct: number, color: string) => {
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, pct));
    return {
      r,
      c,
      offset: c * (1 - clamped / 100),
      color
    };
  };
  return [
    ring(54, lancar, "#22c55e"),
    ring(43, dpk, "#f59e0b"),
    ring(32, Math.min(100, npl * 5), "#ef4444")
  ];
});
</script>

<template>
  <section class="npl-card">
    <div class="npl-header">
      <div>
        <h2>Rasio NPL (%) &amp; Kualitas Kolektibilitas</h2>
        <p class="npl-sub">Komposisi portofolio kredit berdasarkan baki debet aktif</p>
      </div>
      <span class="health-pill" :class="healthStatus.cls">{{ healthStatus.label }}</span>
    </div>

    <div class="npl-body">
      <div class="ring-col">
        <div class="ring-stage">
          <svg class="ring-svg" viewBox="0 0 136 136" aria-label="Grafik cincin kolektibilitas">
            <g transform="rotate(-90 68 68)">
              <template v-for="item in ringData" :key="item.r">
                <circle
                  cx="68"
                  cy="68"
                  :r="item.r"
                  fill="none"
                  stroke="var(--bg-surface-soft)"
                  stroke-width="7.5"
                />
                <circle
                  cx="68"
                  cy="68"
                  :r="item.r"
                  fill="none"
                  :stroke="item.color"
                  stroke-width="7.5"
                  stroke-linecap="round"
                  :stroke-dasharray="item.c"
                  :stroke-dashoffset="item.offset"
                />
              </template>
            </g>
          </svg>
          <div class="ring-center tabular-num">
            <span class="center-lbl">NPL</span>
            <strong>{{ nplGross.toFixed(2).replace(".", ",") }}%</strong>
          </div>
        </div>

        <div class="ring-pills">
          <div class="ring-pill tabular-num">
            <span>RR: <strong>{{ rrVal.toFixed(2).replace(".", ",") }}%</strong></span>
            <span class="sep">•</span>
            <span>LAR: <strong>{{ larVal.toFixed(2).replace(".", ",") }}%</strong></span>
          </div>
          <div class="ring-pill npl-gross tabular-num">
            <span>NPL GROSS:</span>
            <strong :class="healthStatus.cls">{{ nplGross.toFixed(2).replace(".", ",") }}%</strong>
          </div>
        </div>
      </div>

      <ul class="kol-list">
        <li v-for="row in rows" :key="row.kode" class="kol-item">
          <div class="kol-row-top">
            <span class="kol-name">
              <span class="kol-dot" :style="{ background: row.warnaDot }" />
              <span>{{ row.label }}</span>
            </span>
            <strong class="kol-pct tabular-num">{{ row.persen.toFixed(2).replace(".", ",") }}%</strong>
          </div>

          <div class="kol-row-sub">
            <span class="kol-nom tabular-num">{{ row.nominal }}</span>
            <span class="kol-delta tabular-num" :class="row.arahDelta">{{ row.delta }}</span>
          </div>

          <div class="kol-bar-track">
            <div
              class="kol-bar-fill"
              :style="{ width: `${Math.min(100, row.persen)}%`, background: row.warnaDot }"
            />
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.npl-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 18px;
  padding: 18px;
  box-shadow: var(--shadow-soft);
}

.npl-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 18px;
}

.npl-header h2 {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
}

.npl-sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.health-pill {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}

.health-pill.good {
  background: rgba(34, 197, 94, 0.14);
  color: #16a34a;
}

.health-pill.warn {
  background: rgba(245, 158, 11, 0.15);
  color: #d97706;
}

.health-pill.danger {
  background: rgba(239, 68, 68, 0.15);
  color: #dc2626;
}

.npl-body {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
  align-items: center;
}

@media (min-width: 680px) {
  .npl-body {
    grid-template-columns: 220px minmax(0, 1fr);
    gap: 24px;
  }
}

.ring-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.ring-stage {
  position: relative;
  width: 152px;
  height: 152px;
  display: grid;
  place-items: center;
}

.ring-svg {
  width: 152px;
  height: 152px;
}

.ring-center {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.1;
}

.center-lbl {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
}

.ring-center strong {
  font-size: 14px;
  font-weight: 800;
}

.ring-pills {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ring-pill {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  font-size: 11px;
  color: var(--text-secondary);
}

.ring-pill strong {
  color: var(--text-primary);
}

.ring-pill strong.good {
  color: #16a34a;
}

.ring-pill strong.warn {
  color: #d97706;
}

.ring-pill strong.danger {
  color: #dc2626;
}

.sep {
  opacity: 0.4;
}

.kol-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.kol-row-top,
.kol-row-sub {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.kol-name {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
}

.kol-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  flex-shrink: 0;
}

.kol-pct {
  font-size: 13px;
  font-weight: 700;
}

.kol-row-sub {
  margin-top: 2px;
  margin-bottom: 5px;
  padding-left: 16px;
  font-size: 11.5px;
  color: var(--text-secondary);
}

.kol-delta.down {
  color: #16a34a;
}

.kol-delta.up {
  color: #dc2626;
}

.kol-bar-track {
  height: 4.5px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  overflow: hidden;
}

.kol-bar-fill {
  height: 100%;
  border-radius: 999px;
}
</style>
