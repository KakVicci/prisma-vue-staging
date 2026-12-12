<script setup lang="ts">
import { computed } from "vue";
import PrismaIcon from "./PrismaIcon.vue";
import {
  datasetCounts,
  logoutSession,
  prismaStore,
  syncDatabase
} from "../stores/prismaStore";

const isSyncing = computed(() => prismaStore.syncStatus === "syncing");

function closeModal() {
  prismaStore.profileModalOpen = false;
}
</script>

<template>
  <div
    v-if="prismaStore.profileModalOpen && prismaStore.session"
    class="modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="Profil dan Sinkronisasi PRISMA"
    @click.self="closeModal"
  >
    <section class="profile-card">
      <div class="profile-head">
        <div>
          <h3>{{ prismaStore.session.nama }}</h3>
          <p class="sub-meta">
            {{ prismaStore.session.jabatan }} • NIP {{ prismaStore.session.nip }}
          </p>
        </div>
        <button type="button" class="close-btn" aria-label="Tutup" @click="closeModal">✕</button>
      </div>

      <div class="badge-row">
        <span class="meta-pill">Role: {{ prismaStore.session.role }}</span>
        <span class="meta-pill">Cabang: {{ prismaStore.session.cabangAkses }}</span>
        <span class="meta-pill">{{ prismaStore.session.tipeUser.toUpperCase() }}</span>
      </div>

      <div class="sync-box">
        <div class="sync-box-head">
          <strong>Status Data Live (Code.gs)</strong>
          <span class="sync-time tabular-num">
            {{ prismaStore.lastSyncedAt || "Belum disinkronkan" }}
          </span>
        </div>

        <div class="counts-grid">
          <div class="count-cell">
            <span class="count-label">Debitur</span>
            <strong class="tabular-num">{{ datasetCounts.debitur }}</strong>
          </div>
          <div class="count-cell">
            <span class="count-label">Pipeline</span>
            <strong class="tabular-num">{{ datasetCounts.pipeline }}</strong>
          </div>
          <div class="count-cell">
            <span class="count-label">Janji</span>
            <strong class="tabular-num">{{ datasetCounts.janji }}</strong>
          </div>
          <div class="count-cell">
            <span class="count-label">Log Tagih</span>
            <strong class="tabular-num">{{ datasetCounts.logTagih }}</strong>
          </div>
        </div>

        <p v-if="prismaStore.syncMessage" class="sync-msg" :class="prismaStore.syncStatus">
          {{ prismaStore.syncMessage }}
        </p>
      </div>

      <div class="actions">
        <button
          type="button"
          class="btn-sync"
          :disabled="isSyncing"
          @click="syncDatabase(true)"
        >
          <PrismaIcon name="sync" :size="15" :class="{ spin: isSyncing }" />
          <span>{{ isSyncing ? "Menyinkronkan Database..." : "Sinkronisasi Database" }}</span>
        </button>

        <button type="button" class="btn-logout" @click="logoutSession">
          Keluar dari PRISMA
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(0, 0, 0, 0.56);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  display: grid;
  place-items: center;
  padding: 16px;
}

.profile-card {
  width: 100%;
  max-width: 420px;
  border-radius: 22px;
  padding: 22px;
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-float);
}

.profile-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.profile-head h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.sub-meta {
  margin: 3px 0 0;
  font-size: 12px;
  color: var(--text-secondary);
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

.badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.meta-pill {
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  border: 1px solid var(--border-hairline);
  font-size: 11px;
  font-weight: 600;
}

.sync-box {
  padding: 13px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  margin-bottom: 14px;
}

.sync-box-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  margin-bottom: 10px;
}

.sync-time {
  color: var(--text-secondary);
  font-size: 11px;
}

.counts-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.count-cell {
  padding: 8px 6px;
  border-radius: 10px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.count-label {
  font-size: 10px;
  color: var(--text-secondary);
}

.count-cell strong {
  font-size: 13.5px;
}

.sync-msg {
  margin: 10px 0 0;
  font-size: 11.5px;
  color: var(--text-secondary);
}

.sync-msg.error {
  color: #dc2626;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.btn-sync,
.btn-logout {
  height: 42px;
  border-radius: 12px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  cursor: pointer;
}

.btn-sync {
  border: none;
  background: var(--text-primary);
  color: var(--bg-page);
}

.btn-sync:disabled {
  opacity: 0.6;
  cursor: wait;
}

.btn-logout {
  border: 1px solid color-mix(in srgb, #ef4444 35%, transparent);
  background: transparent;
  color: #ef4444;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
