<script setup lang="ts">
import PrismaIcon from "./PrismaIcon.vue";
import {
  PRISMA_NAV_ITEMS,
  prismaStore,
  setActiveModule
} from "../stores/prismaStore";
import type { PrismaModuleId } from "../types/prisma";

const dockItems: { id: PrismaModuleId; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "collection", label: "Kredit" },
  { id: "pipeline", label: "Pipeline" }
];
</script>

<template>
  <div v-if="prismaStore.mobileMoreOpen" class="more-backdrop" @click.self="prismaStore.mobileMoreOpen = false">
    <div class="more-sheet">
      <div class="more-header">
        <strong>Semua Modul PRISMA</strong>
        <button type="button" class="close-btn" @click="prismaStore.mobileMoreOpen = false">✕</button>
      </div>
      <div class="more-grid">
        <button
          v-for="item in PRISMA_NAV_ITEMS"
          :key="item.id"
          type="button"
          class="more-tile"
          :class="{ active: prismaStore.activeModule === item.id }"
          @click="setActiveModule(item.id)"
        >
          <span class="tile-icon">
            <PrismaIcon :name="item.id" :size="19" />
          </span>
          <span class="tile-label">{{ item.label }}</span>
        </button>
      </div>
    </div>
  </div>

  <nav class="bottom-dock" aria-label="Navigasi bawah mobile">
    <div class="dock-pill">
      <button
        v-for="item in dockItems"
        :key="item.id"
        type="button"
        class="dock-btn"
        :class="{ active: prismaStore.activeModule === item.id }"
        @click="setActiveModule(item.id)"
      >
        <PrismaIcon :name="item.id" :size="18" />
        <span v-if="prismaStore.activeModule === item.id" class="dock-text">{{ item.label }}</span>
      </button>

      <button
        type="button"
        class="dock-btn"
        :class="{ active: prismaStore.mobileMoreOpen }"
        aria-label="Menu lainnya"
        @click="prismaStore.mobileMoreOpen = !prismaStore.mobileMoreOpen"
      >
        <PrismaIcon name="menu" :size="18" />
      </button>
    </div>

    <button
      type="button"
      class="ai-fab"
      :class="{ active: prismaStore.activeModule === 'ai' }"
      aria-label="Asisten AI"
      @click="setActiveModule('ai')"
    >
      <PrismaIcon name="ai" :size="19" />
    </button>
  </nav>
</template>

<style scoped>
.bottom-dock {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 45;
  padding: 10px 14px max(12px, var(--safe-bottom));
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  pointer-events: none;
}

@media (min-width: 992px) {
  .bottom-dock,
  .more-backdrop {
    display: none;
  }
}

.dock-pill {
  pointer-events: auto;
  flex: 1;
  max-width: 340px;
  height: 54px;
  padding: 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-soft);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.dock-btn {
  height: 42px;
  min-width: 44px;
  padding: 0 12px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
}

.dock-btn.active {
  background: var(--text-primary);
  color: var(--bg-page);
}

.dock-text {
  white-space: nowrap;
}

.ai-fab {
  pointer-events: auto;
  width: 52px;
  height: 52px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: var(--text-primary);
  color: var(--bg-page);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: var(--shadow-soft);
}

.ai-fab.active {
  outline: 2px solid var(--text-primary);
  outline-offset: 2px;
}

.more-backdrop {
  position: fixed;
  inset: 0;
  z-index: 44;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: flex-end;
  padding: 12px 12px calc(80px + var(--safe-bottom));
}

.more-sheet {
  width: 100%;
  max-width: 460px;
  margin: 0 auto;
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  border-radius: 22px;
  padding: 16px;
}

.more-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 14px;
}

.close-btn {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface-soft);
  color: var(--text-primary);
  cursor: pointer;
}

.more-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.more-tile {
  padding: 12px 8px;
  border-radius: 14px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  cursor: pointer;
}

.more-tile.active {
  background: var(--text-primary);
  color: var(--bg-page);
  border-color: var(--text-primary);
}

.tile-icon {
  display: inline-flex;
}

.tile-label {
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  line-height: 1.25;
}
</style>
