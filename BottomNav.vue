<script setup lang="ts">
import {
  PRISMA_NAV_ITEMS,
  prismaStore,
  setActiveModule
} from "../stores/prismaStore";
import type { PrismaModuleId } from "../types/prisma";

const dockItems: { id: PrismaModuleId; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "◫" },
  { id: "collection", label: "Kredit", icon: "▤" },
  { id: "pipeline", label: "Pipeline", icon: "▥" }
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
          <span class="tile-icon">{{ item.icon }}</span>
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
        <span>{{ item.icon }}</span>
        <span v-if="prismaStore.activeModule === item.id" class="dock-text">{{ item.label }}</span>
      </button>

      <button
        type="button"
        class="dock-btn"
        :class="{ active: prismaStore.mobileMoreOpen }"
        aria-label="Menu lainnya"
        @click="prismaStore.mobileMoreOpen = !prismaStore.mobileMoreOpen"
      >
        <span>☰</span>
      </button>
    </div>

    <button
      type="button"
      class="ai-fab"
      :class="{ active: prismaStore.activeModule === 'ai' }"
      aria-label="Asisten AI"
      @click="setActiveModule('ai')"
    >
      A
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
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--border-hairline);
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
  font-size: 13px;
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
  padding: 0 16px;
}

.ai-fab {
  pointer-events: auto;
  width: 54px;
  height: 54px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: var(--text-primary);
  color: var(--bg-page);
  font-family: inherit;
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
}

.more-backdrop {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: flex-end;
  padding: 12px;
}

.more-sheet {
  width: 100%;
  max-height: 75dvh;
  overflow-y: auto;
  border-radius: 22px;
  padding: 18px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
}

.more-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: transparent;
  color: var(--text-primary);
  cursor: pointer;
}

.more-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.more-tile {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 12px;
  border-radius: 14px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.more-tile.active {
  background: var(--text-primary);
  color: var(--bg-page);
}
</style>
