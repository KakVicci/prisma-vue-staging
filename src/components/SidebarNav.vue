<script setup lang="ts">
import { computed } from "vue";
import prismaLogo from "../assets/favicon.svg";
import PrismaIcon from "./PrismaIcon.vue";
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
      <img :src="prismaLogo" alt="PRISMA" class="logo-img" />
      <div class="brand-text">
        <div class="logo-row">
          <span class="logo-title">PRISMA</span>
          <span class="version-pill">v3.0</span>
        </div>
        <div class="logo-sub">BY ACHMAD DZULFIKAR</div>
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
          <span class="nav-icon">
            <PrismaIcon :name="item.id" :size="17" />
          </span>
          <span class="nav-label">{{ item.label }}</span>
        </button>
      </div>
    </nav>

    <div class="sidebar-foot">
      <span>PT Bank BPR Jatim</span>
      <span>Cab. Tulungagung • 016</span>
    </div>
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
    width: 256px;
    flex-shrink: 0;
    position: sticky;
    top: 0;
    height: 100dvh;
    padding: 18px 14px 14px;
    background: var(--bg-surface);
    border-right: 1px solid var(--border-hairline);
    overflow-y: auto;
  }
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 4px 8px 16px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--border-hairline);
}

.logo-img {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  object-fit: cover;
  flex-shrink: 0;
}

.brand-text {
  min-width: 0;
}

.logo-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.logo-title {
  font-weight: 700;
  font-size: 15px;
  letter-spacing: -0.02em;
}

.version-pill {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  border: 1px solid var(--border-hairline);
  color: var(--text-secondary);
}

.logo-sub {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  margin-top: 2px;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex: 1;
}

.section-label {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--text-secondary);
  padding: 0 10px;
  margin-bottom: 6px;
}

.nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9.5px 11px;
  border-radius: 12px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background var(--ease-editorial), color var(--ease-editorial);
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
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.nav-label {
  flex: 1;
}

.sidebar-foot {
  margin-top: 16px;
  padding: 12px 10px 2px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 10.5px;
  color: var(--text-secondary);
}
</style>
