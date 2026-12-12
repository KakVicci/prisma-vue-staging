<script setup lang="ts">
import { ref } from "vue";

export interface KpiSwipeItem {
  id: string;
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "good" | "warn" | "danger";
}

const props = defineProps<{
  items: KpiSwipeItem[];
}>();

const activeIdx = ref(0);
const trackRef = ref<HTMLElement | null>(null);

function onScroll() {
  const el = trackRef.value;
  if (!el || props.items.length === 0) return;
  const step = el.clientWidth - 14;
  if (step > 0) {
    activeIdx.value = Math.min(
      props.items.length - 1,
      Math.max(0, Math.round(el.scrollLeft / step))
    );
  }
}
</script>

<template>
  <div class="kpi-swipe-wrap">
    <div ref="trackRef" class="kpi-swipe-track" @scroll.passive="onScroll">
      <article
        v-for="(item, idx) in items"
        :key="item.id"
        class="kpi-card"
        :class="[item.tone || 'default', { inverted: idx === 0 }]"
      >
        <span class="kpi-label">{{ item.label }}</span>
        <strong class="kpi-val tabular-num">{{ item.value }}</strong>
        <span v-if="item.sub" class="kpi-sub tabular-num">{{ item.sub }}</span>
      </article>
    </div>

    <div v-if="items.length > 1" class="dots" aria-hidden="true">
      <span
        v-for="(item, idx) in items"
        :key="item.id"
        class="dot"
        :class="{ active: idx === activeIdx }"
      />
    </div>
  </div>
</template>

<style scoped>
.kpi-swipe-wrap {
  margin-bottom: 14px;
}

.kpi-swipe-track {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  padding-bottom: 2px;
}

.kpi-swipe-track::-webkit-scrollbar {
  display: none;
}

.kpi-card {
  flex: 0 0 calc(100% - 14px);
  scroll-snap-align: start;
  padding: 15px 16px;
  border-radius: 18px;
  background: var(--bg-surface);
  color: var(--text-primary);
  border: 1px solid var(--border-hairline);
  box-shadow: var(--shadow-soft);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.kpi-card.inverted {
  background: var(--bg-hero-card);
  color: var(--text-hero-primary);
  border-color: transparent;
}

@media (min-width: 768px) {
  .kpi-swipe-track {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    overflow: visible;
  }

  .kpi-card {
    flex: auto;
  }

  .dots {
    display: none;
  }
}

.kpi-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.kpi-card.inverted .kpi-label {
  color: var(--text-hero-muted);
}

.kpi-val {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.kpi-card.good .kpi-val {
  color: #16a34a;
}

.kpi-card.warn .kpi-val {
  color: #d97706;
}

.kpi-card.danger .kpi-val {
  color: #dc2626;
}

.kpi-sub {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.kpi-card.inverted .kpi-sub {
  color: var(--text-hero-muted);
}

.dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 8px;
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
</style>
