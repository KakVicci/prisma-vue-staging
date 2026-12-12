<script setup lang="ts">
import { computed } from "vue";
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

      <!-- Tombol Sync DB di Profil (konsisten untuk mobile & desktop seperti V262) -->
      <div class="actions">
        <button
          type="button"
          class="btn-sync"
          :disabled="isSyncing"
          @click="syncDatabase(true)"
        >
          {{ isSyncing ? "Menyinkronkan Database..." : "↻ Sinkronisasi Database" }}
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
  background: rgba(0, 0, 0, 0.58);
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
  border: 1px solid var(--border-hairline);
}

.profile-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.profile-head h3 {
  margin: 0 0 4px;
  font-size: 17px;
}

.sub-meta {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-secondary);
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

.badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}

.meta-pill {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11.5px;
  font-weight: 600;
}

.sync-box {
  padding: 14px;
  border-radius: 16px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
  margin-bottom: 16px;
}

.sync-box-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12.5px;
  margin-bottom: 10px;
}

.sync-time {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.counts-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.count-cell {
  padding: 8px 6px;
  border-radius: 10px;
  background: var(--bg-surface);
  text-align: center;
}

.count-label {
  display: block;
  font-size: 10.5px;
  color: var(--text-secondary);
  margin-bottom: 2px;
}

.count-cell strong {
  font-size: 14px;
}

.sync-msg {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.sync-msg.error {
  color: #ef4444;
}

.sync-msg.success {
  color: #16a34a;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.btn-sync,
.btn-logout {
  height: 44px;
  border-radius: 12px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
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
  border: 1px solid rgba(239, 68, 68, 0.35);
  background: transparent;
  color: #ef4444;
}
</style>
