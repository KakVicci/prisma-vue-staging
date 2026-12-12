<script setup lang="ts">
import { computed } from "vue";
import {
  datasetCounts,
  prismaStore,
  setSelectedCabang,
  syncDatabase,
  toggleTheme
} from "../stores/prismaStore";

const initial = computed(() => {
  const n = prismaStore.session?.nama || "U";
  return n.trim().charAt(0).toUpperCase() || "U";
});

const isSyncing = computed(() => prismaStore.syncStatus === "syncing");

function onBranchChange(e: Event) {
  const val = (e.target as HTMLSelectElement).value;
  setSelectedCabang(val);
}
</script>

<template>
  <header class="top-bar">
    <div class="top-bar-inner">
      <div class="left-group">
        <span class="brand-mark">PRISMA</span>
        <select
          class="branch-select"
          :value="prismaStore.selectedCabang"
          aria-label="Filter cabang"
          @change="onBranchChange"
        >
          <option
            v-for="cab in prismaStore.availableCabang"
            :key="cab"
            :value="cab"
          >
            {{ cab === "ALL" ? "Semua Cabang" : cab }}
          </option>
          <option
            v-if="!prismaStore.availableCabang.includes(prismaStore.selectedCabang)"
            :value="prismaStore.selectedCabang"
          >
            {{ prismaStore.selectedCabang }}
          </option>
        </select>
      </div>

      <div class="right-group">
        <!-- Tombol Sync hanya tampil di desktop; di mobile dipindah ke Profil (standar V262) -->
        <button
          type="button"
          class="sync-desktop-btn"
          :disabled="isSyncing"
          @click="syncDatabase(true)"
        >
          <span :class="{ spin: isSyncing }">↻</span>
          <span>{{ isSyncing ? "Menyinkronkan..." : "Sync DB" }}</span>
        </button>

        <button
          type="button"
          class="icon-btn"
          :aria-label="prismaStore.isDark ? 'Mode Terang' : 'Mode Gelap'"
          @click="toggleTheme"
        >
          {{ prismaStore.isDark ? "☀" : "☾" }}
        </button>

        <button
          type="button"
          class="icon-btn notif-btn"
          aria-label="Janji Bayar"
          @click="prismaStore.activeModule = 'collection'"
        >
          🔔
          <span v-if="datasetCounts.janji > 0" class="notif-badge tabular-num">
            {{ datasetCounts.janji }}
          </span>
        </button>

        <button
          type="button"
          class="icon-btn avatar-btn"
          aria-label="Profil & Sinkronisasi"
          @click="prismaStore.profileModalOpen = true"
        >
          <span>{{ initial }}</span>
          <span
            class="sync-indicator"
            :class="prismaStore.syncStatus"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.top-bar {
  position: sticky;
  top: 0;
  z-index: 40;
  padding-top: var(--safe-top);
  background: color-mix(in srgb, var(--bg-page) 88%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--border-hairline);
}

.top-bar-inner {
  height: var(--topbar-h);
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.left-group,
.right-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-mark {
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 0.08em;
}

@media (min-width: 992px) {
  .brand-mark {
    display: none;
  }
}

.branch-select {
  height: 36px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.sync-desktop-btn {
  display: none;
  height: 36px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

@media (min-width: 768px) {
  .sync-desktop-btn {
    display: inline-flex;
  }
}

.spin {
  display: inline-block;
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.icon-btn {
  position: relative;
  width: 38px;
  height: 38px;
  border-radius: 999px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-surface);
  color: var(--text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 14px;
  font-weight: 700;
}

.notif-badge {
  position: absolute;
  top: -3px;
  right: -3px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #e11d48;
  color: #ffffff;
  font-size: 10.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.sync-indicator {
  position: absolute;
  bottom: 1px;
  right: 1px;
  width: 9px;
  height: 9px;
  border-radius: 999px;
  border: 2px solid var(--bg-surface);
  background: #9ca3af;
}

.sync-indicator.success {
  background: #22c55e;
}

.sync-indicator.syncing {
  background: #f59e0b;
}

.sync-indicator.error {
  background: #ef4444;
}
</style>
