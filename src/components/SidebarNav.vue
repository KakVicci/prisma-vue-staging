<script setup lang="ts">
import { ref, watch } from "vue";
import prismaLogo from "../assets/favicon.svg";
import PrismaIcon from "./PrismaIcon.vue";
import {
  prismaStore,
  setActiveModule,
  setTheme
} from "../stores/prismaStore";
import type { PrismaModuleId } from "../types/prisma";

const kreditOpen = ref(true);
const pipelineOpen = ref(false);

const kreditItems: { id: PrismaModuleId; label: string }[] = [
  { id: "simulasi", label: "Simulasi Kredit" },
  { id: "restrukturisasi", label: "Simulasi Restrukturisasi" },
  { id: "potensi", label: "Potensi Kredit" },
  { id: "estimasi-npl", label: "Pantau Kolektibilitas" }
];

watch(
  () => prismaStore.activeModule,
  (mod) => {
    if (kreditItems.some((k) => k.id === mod)) kreditOpen.value = true;
    if (mod === "pipeline") pipelineOpen.value = true;
  },
  { immediate: true }
);
</script>

<template>
  <aside class="sidebar" aria-label="Navigasi PRISMA">
    <div class="sidebar-brand">
      <img :src="prismaLogo" alt="PRISMA" class="logo-img" />
      <div class="brand-text">
        <div class="logo-title">PRISMA</div>
        <div class="logo-sub">by Achmad Dzulfikar</div>
      </div>
    </div>

    <div class="menu-label">NAVIGATION</div>

    <nav class="sidebar-nav">
      <button
        type="button"
        class="nav-item"
        :class="{ active: prismaStore.activeModule === 'dashboard' }"
        @click="setActiveModule('dashboard')"
      >
        <span class="nav-icon"><PrismaIcon name="dashboard" :size="16" /></span>
        <span class="nav-label">Dashboard</span>
      </button>

      <!-- Accordion: Kredit -->
      <div class="nav-group">
        <button
          type="button"
          class="nav-item group-toggle"
          :class="{ open: kreditOpen }"
          @click="kreditOpen = !kreditOpen"
        >
          <span class="nav-icon"><PrismaIcon name="simulasi" :size="16" /></span>
          <span class="nav-label">Kredit</span>
          <span class="chevron">{{ kreditOpen ? "▾" : "▸" }}</span>
        </button>

        <div v-if="kreditOpen" class="submenu">
          <button
            v-for="sub in kreditItems"
            :key="sub.id"
            type="button"
            class="nav-item sub-item"
            :class="{ active: prismaStore.activeModule === sub.id }"
            @click="setActiveModule(sub.id)"
          >
            <span class="nav-icon"><PrismaIcon :name="sub.id" :size="15" /></span>
            <span class="nav-label">{{ sub.label }}</span>
          </button>
        </div>
      </div>

      <!-- Accordion: Data Pipeline -->
      <div class="nav-group">
        <button
          type="button"
          class="nav-item group-toggle"
          :class="{ open: pipelineOpen }"
          @click="pipelineOpen = !pipelineOpen"
        >
          <span class="nav-icon"><PrismaIcon name="pipeline" :size="16" /></span>
          <span class="nav-label">Data Pipeline</span>
          <span class="chevron">{{ pipelineOpen ? "▾" : "▸" }}</span>
        </button>

        <div v-if="pipelineOpen" class="submenu">
          <button
            type="button"
            class="nav-item sub-item"
            :class="{ active: prismaStore.activeModule === 'pipeline' }"
            @click="setActiveModule('pipeline')"
          >
            <span class="nav-icon"><PrismaIcon name="pipeline" :size="15" /></span>
            <span class="nav-label">Pipeline Kredit</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        class="nav-item"
        :class="{ active: prismaStore.activeModule === 'administrasi' }"
        @click="setActiveModule('administrasi')"
      >
        <span class="nav-icon"><PrismaIcon name="administrasi" :size="16" /></span>
        <span class="nav-label">Administrasi</span>
      </button>

      <button
        type="button"
        class="nav-item"
        :class="{ active: prismaStore.activeModule === 'collection' }"
        @click="setActiveModule('collection')"
      >
        <span class="nav-icon"><PrismaIcon name="collection" :size="16" /></span>
        <span class="nav-label">Nominatif Kredit</span>
      </button>

      <button
        type="button"
        class="nav-item"
        :class="{ active: prismaStore.activeModule === 'rute' }"
        @click="setActiveModule('rute')"
      >
        <span class="nav-icon"><PrismaIcon name="rute" :size="16" /></span>
        <span class="nav-label">Rute Lapangan</span>
      </button>

      <button
        type="button"
        class="nav-item"
        :class="{ active: prismaStore.activeModule === 'settings' }"
        @click="setActiveModule('settings')"
      >
        <span class="nav-icon"><PrismaIcon name="settings" :size="16" /></span>
        <span class="nav-label">Settings</span>
      </button>
    </nav>

    <!-- Kartu Khusus PRISMA AI khas V264 -->
    <div class="ai-special-wrap">
      <button
        type="button"
        class="ai-special-btn"
        :class="{ active: prismaStore.activeModule === 'ai' }"
        @click="setActiveModule('ai')"
      >
        <span class="ai-icon"><PrismaIcon name="ai" :size="17" /></span>
        <span class="ai-text">
          <strong>PRISMA AI</strong>
          <span>Asisten Cerdas Kredit</span>
        </span>
      </button>
    </div>

    <div class="sidebar-foot">
      <div class="foot-meta">
        <span>PT Bank BPR Jatim</span>
        <span>Cab. Tulungagung • 016</span>
      </div>
      <div class="theme-mini" role="radiogroup" aria-label="Mode tema">
        <button
          type="button"
          class="theme-mini-btn"
          :class="{ active: !prismaStore.isDark }"
          title="Mode Terang"
          @click="setTheme(false)"
        >
          <PrismaIcon name="sun" :size="13" />
        </button>
        <button
          type="button"
          class="theme-mini-btn"
          :class="{ active: prismaStore.isDark }"
          title="Mode Gelap"
          @click="setTheme(true)"
        >
          <PrismaIcon name="moon" :size="13" />
        </button>
      </div>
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
    width: 260px;
    flex-shrink: 0;
    position: sticky;
    top: 0;
    height: 100dvh;
    padding: 18px 14px 14px;
    background: #141414;
    color: #f5f5f7;
    border-right: 1px solid rgba(255, 255, 255, 0.08);
    overflow-y: auto;
  }
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 2px 8px 16px;
  margin-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.logo-img {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  object-fit: cover;
  flex-shrink: 0;
}

.logo-title {
  font-weight: 800;
  font-size: 16px;
  letter-spacing: -0.02em;
  color: #ffffff;
}

.logo-sub {
  font-size: 10.5px;
  color: #a3a3a3;
  margin-top: 1px;
}

.menu-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #737373;
  padding: 0 10px;
  margin-bottom: 8px;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;
}

.nav-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.submenu {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: 14px;
  margin: 2px 0 4px;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
  margin-left: 16px;
}

.nav-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 11px;
  border: none;
  background: transparent;
  color: #a3a3a3;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
}

.nav-item.active {
  background: #ffffff;
  color: #111111;
  font-weight: 700;
}

.sub-item {
  font-size: 12.5px;
  padding: 8px 10px;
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

.chevron {
  font-size: 11px;
  opacity: 0.7;
}

.ai-special-wrap {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.ai-special-btn {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 13px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}

.ai-special-btn.active {
  background: #ffffff;
  color: #111111;
  border-color: #ffffff;
}

.ai-icon {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.12);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ai-special-btn.active .ai-icon {
  background: rgba(17, 17, 17, 0.1);
}

.ai-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.ai-text strong {
  font-size: 12.5px;
  font-weight: 700;
}

.ai-text span {
  font-size: 10.5px;
  opacity: 0.72;
}

.sidebar-foot {
  margin-top: 12px;
  padding: 10px 6px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.foot-meta {
  display: flex;
  flex-direction: column;
  font-size: 10px;
  color: #86868b;
  line-height: 1.35;
}

.theme-mini {
  display: inline-flex;
  padding: 2px;
  border-radius: 999px;
  background: #222222;
  border: 1px solid #333333;
}

.theme-mini-btn {
  width: 26px;
  height: 24px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: #a3a3a3;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.theme-mini-btn.active {
  background: #ffffff;
  color: #111111;
}
</style>
