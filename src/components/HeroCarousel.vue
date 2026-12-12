<script setup lang="ts">
import { ref } from "vue";
import type { HeroMetric } from "../types/prisma";

const props = defineProps<{
  items: HeroMetric[];
}>();

const activeIdx = ref(0);
const trackRef = ref<HTMLElement | null>(null);

function onScroll() {
  const el = trackRef.value;
  if (!el || props.items.length === 0) return;
  const cardWidth = el.clientWidth - 14;
  if (cardWidth > 0) {
    activeIdx.value = Math.min(
      props.items.length - 1,
      Math.max(0, Math.round(el.scrollLeft / cardWidth))
    );
  }
}

function trendTone(val: string): "pos" | "neg" | "neutral" {
  const s = val.trim();
  if (s.startsWith("+")) return "pos";
  if (s.startsWith("-")) return "neg";
  return "neutral";
}

function subLabels(id: string): [string, string, string, string] {
  if (id === "total-debitur") return ["vs Bln Lalu", "vs Thn Lalu", "JT Hari Ini", "JT H+1..3"];
  if (id === "kualitas-kredit") return ["Rasio LAR", "NPL Gross", "Rekening L3", "Downgrade"];
  return ["vs Bln Lalu", "vs Thn Lalu", "Realisasi Bruto", "Realisasi Netto"];
}
</script>

<template>
  <section class="carousel-wrap">
    <div ref="trackRef" class="carousel-track" @scroll.passive="onScroll">
      <article
        v-for="(item, idx) in items"
        :key="item.id"
        class="hero-card"
        :class="{ inverted: idx === 0 }"
      >
        <div class="hero-top">
          <div class="hero-label">{{ item.label }}</div>
          <span class="hero-index tabular-num">0{{ idx + 1 }}</span>
        </div>

        <div class="hero-value tabular-num">{{ item.nilaiUtama }}</div>

        <div class="trend-pills">
          <div class="trend-pill">
            <span class="pill-lbl">{{ subLabels(item.id)[0] }}</span>
            <strong class="pill-val tabular-num" :class="trendTone(item.vsBlnLalu)">
              {{ item.vsBlnLalu }}
            </strong>
          </div>
          <div class="trend-pill">
            <span class="pill-lbl">{{ subLabels(item.id)[1] }}</span>
            <strong class="pill-val tabular-num" :class="trendTone(item.vsThnLalu)">
              {{ item.vsThnLalu }}
            </strong>
          </div>
        </div>

        <div class="hero-footer-grid">
          <div>
            <span class="sub-label">{{ subLabels(item.id)[2] }}</span>
            <strong class="tabular-num">{{ item.realisasiBruto }}</strong>
          </div>
          <div>
            <span class="sub-label">{{ subLabels(item.id)[3] }}</span>
            <strong class="tabular-num" :class="trendTone(item.realisasiNetto)">
              {{ item.realisasiNetto }}
            </strong>
          </div>
        </div>

        <div class="target-row">
          <span class="target-lbl">{{ item.targetLabel }}</span>
          <strong class="tabular-num">{{ item.targetPct.toFixed(1) }}%</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: `${Math.min(100, item.targetPct)}%` }" />
        </div>
      </article>
    </div>

    <div class="dots" role="tablist" aria-label="Indikator kartu KPI">
      <span
        v-for="(item, idx) in items"
        :key="item.id"
        class="dot"
        :class="{ active: idx === activeIdx }"
      />
    </div>
  </section>
</template>

<style scoped>
.carousel-wrap {
  margin-bottom: 16px;
}

.carousel-track {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  padding-bottom: 4px;
}

.carousel-track::-webkit-scrollbar {
  display: none;
}

.hero-card {
  flex: 0 0 calc(100% - 14px);
  scroll-snap-align: start;
  border-radius: 18px;
  padding: 18px;
  background: var(--bg-surface);
  color: var(--text-primary);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-soft);
  display: flex;
  flex-direction: column;
}

.hero-card.inverted {
  background: var(--bg-hero-card);
  color: var(--text-hero-primary);
  border-color: transparent;
}

@media (min-width: 860px) {
  .hero-card {
    flex: 1 1 0;
  }
}

.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.hero-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-secondary);
}

.hero-card.inverted .hero-label {
  color: var(--text-hero-muted);
}

.hero-index {
  font-size: 10.5px;
  font-weight: 700;
  opacity: 0.45;
}

.hero-value {
  font-size: clamp(21px, 5.2vw, 27px);
  font-weight: 800;
  letter-spacing: -0.03em;
  margin-bottom: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.trend-pills {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 12px;
}

.trend-pill {
  padding: 8px 10px;
  border-radius: 11px;
  background: var(--bg-surface-soft);
  border: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.hero-card.inverted .trend-pill {
  background: color-mix(in srgb, var(--text-hero-primary) 8%, transparent);
  border-color: color-mix(in srgb, var(--text-hero-primary) 14%, transparent);
}

.pill-lbl {
  font-size: 10.5px;
  color: var(--text-secondary);
}

.hero-card.inverted .pill-lbl {
  color: var(--text-hero-muted);
}

.pill-val {
  font-size: 11.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pill-val.pos,
.hero-footer-grid strong.pos {
  color: #16a34a;
}

.pill-val.neg,
.hero-footer-grid strong.neg {
  color: #dc2626;
}

.hero-card.inverted .pill-val.pos,
.hero-card.inverted .hero-footer-grid strong.pos {
  color: #4ade80;
}

.hero-card.inverted .pill-val.neg,
.hero-card.inverted .hero-footer-grid strong.neg {
  color: #f87171;
}

.hero-footer-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 12px;
  padding: 10px 0;
  border-top: 1px solid var(--border-hairline);
  border-bottom: 1px solid var(--border-hairline);
  margin-bottom: 12px;
}

.hero-card.inverted .hero-footer-grid {
  border-color: color-mix(in srgb, var(--text-hero-muted) 25%, transparent);
}

.sub-label {
  display: block;
  font-size: 10.5px;
  color: var(--text-secondary);
  margin-bottom: 2px;
}

.hero-card.inverted .sub-label {
  color: var(--text-hero-muted);
}

.hero-footer-grid strong {
  font-size: 12.5px;
}

.target-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  margin-bottom: 6px;
}

.target-lbl {
  color: var(--text-secondary);
}

.hero-card.inverted .target-lbl {
  color: var(--text-hero-muted);
}

.progress-track {
  height: 5px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  overflow: hidden;
}

.hero-card.inverted .progress-track {
  background: color-mix(in srgb, var(--text-hero-muted) 28%, transparent);
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--text-primary);
}

.hero-card.inverted .progress-fill {
  background: var(--text-hero-primary);
}

.dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--dot-inactive);
  transition: width 0.2s ease, background 0.2s ease;
}

.dot.active {
  width: 22px;
  background: var(--dot-active);
}

@media (min-width: 860px) {
  .dots {
    display: none;
  }
}
</style>
