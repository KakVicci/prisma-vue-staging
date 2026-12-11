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
</script>

<template>
  <section class="carousel-wrap">
    <div ref="trackRef" class="carousel-track" @scroll.passive="onScroll">
      <article v-for="item in items" :key="item.id" class="hero-card">
        <div class="hero-label">{{ item.label }}</div>
        <div class="hero-value tabular-num">{{ item.nilaiUtama }}</div>

        <div class="hero-grid">
          <div>
            <span class="sub-label">vs Bln Lalu</span>
            <strong class="tabular-num">{{ item.vsBlnLalu }}</strong>
          </div>
          <div>
            <span class="sub-label">vs Thn Lalu</span>
            <strong class="tabular-num">{{ item.vsThnLalu }}</strong>
          </div>
          <div>
            <span class="sub-label">Realisasi Bruto</span>
            <strong class="tabular-num">{{ item.realisasiBruto }}</strong>
          </div>
          <div>
            <span class="sub-label">Realisasi Netto</span>
            <strong class="tabular-num">{{ item.realisasiNetto }}</strong>
          </div>
        </div>

        <div class="target-row">
          <span>{{ item.targetLabel }}</span>
          <strong class="tabular-num">{{ item.targetPct.toFixed(1) }}%</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: `${Math.min(100, item.targetPct)}%` }" />
        </div>
      </article>
    </div>

    <div class="dots" role="tablist" aria-label="Indikator kartu">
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
  gap: 10px;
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
  border-radius: 20px;
  padding: 18px;
  background: var(--bg-hero-card);
  color: var(--text-hero-primary);
  border: 1px solid var(--border-hairline);
}

@media (min-width: 768px) {
  .hero-card {
    flex: 1 1 0;
  }
}

.hero-label {
  font-size: 12.5px;
  color: var(--text-hero-muted);
  margin-bottom: 4px;
}

.hero-value {
  font-size: clamp(22px, 5.8vw, 30px);
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: 14px;
}

.hero-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
  padding: 12px 0;
  border-top: 1px solid color-mix(in srgb, var(--text-hero-muted) 25%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--text-hero-muted) 25%, transparent);
  margin-bottom: 12px;
}

.sub-label {
  display: block;
  font-size: 11px;
  color: var(--text-hero-muted);
  margin-bottom: 2px;
}

.hero-grid strong {
  font-size: 13px;
}

.target-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 6px;
}

.progress-track {
  height: 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--text-hero-muted) 28%, transparent);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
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

@media (min-width: 768px) {
  .dots {
    display: none;
  }
}
</style>
