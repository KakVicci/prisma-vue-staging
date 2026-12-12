<script setup lang="ts">
import { computed } from "vue";
import {
  PRISMA_NAV_ITEMS,
  prismaStore,
  setActiveModule
} from "../stores/prismaStore";
import type { PrismaNavItem } from "../types/prisma";

const groups: PrismaNavItem["group"][] = ["Utama", "Kredit & Collection", "Operasional"];

const itemsByGroup = computed(() =>
  groups.map((group) => ({
    group,
    items: PRISMA_NAV_ITEMS.filter((item) => item.group === group)
  }))
);
</script>

<template>
  <aside class="sidebar" aria-label="Navigasi PRISMA">
    <div class="sidebar-brand">
      <div class="logo-dot" />
      <div>
        <div class="logo-title">PRISMA</div>
        <div class="logo-sub">Vue 3 Staging • Fase 1</div>
      </div>
    </div>

    <nav class="sidebar-nav">
      <div v-for="section in itemsByGroup" :key="section.group" class="nav-section">
        <div class="section-label">{{ section.group }}</div>
        <button
          v-for="item in section.items"
          :key="item.id"
          type="button"
          class="nav-item"
          :class="{ active: prismaStore.activeModule === item.id }"
          @click="setActiveModule(item.id)"
        >
          <span class="nav-icon">{{ item.icon }}</span>
          <span class="nav-label">{{ item.label }}</span>
          <span v-if="item.fase > 1" class="fase-pill">F{{ item.fase }}</span>
        </button>
      </div>
    </nav>
  </aside>
</template>

<style scoped>
.sidebar {
  display: none;
}

@media (min-width: 992px) {
  .sidebar {
    display: flex;
    flex-direction: column;
    width: 248px;
    flex-shrink: 0;
    position: sticky;
    top: 0;
    height: 100dvh;
    padding: 18px 14px;
    background: var(--bg-surface);
    border-right: 1px solid var(--border-hairline);
    overflow-y: auto;
  }
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px 18px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--border-hairline);
}

.logo-dot {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  background: var(--text-primary);
}

.logo-title {
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.08em;
}

.logo-sub {
  font-size: 11px;
  color: var(--text-secondary);
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.section-label {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.07em;
  color: var(--text-secondary);
  padding: 0 10px;
  margin-bottom: 6px;
}

.nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 12px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
}

.nav-item:hover {
  background: var(--bg-surface-soft);
  color: var(--text-primary);
}

.nav-item.active {
  background: var(--text-primary);
  color: var(--bg-page);
  font-weight: 600;
}

.nav-icon {
  width: 18px;
  text-align: center;
  font-size: 14px;
}

.nav-label {
  flex: 1;
}

.fase-pill {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 12%, transparent);
}
</style>
