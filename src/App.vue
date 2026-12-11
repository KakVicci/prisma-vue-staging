<script setup lang="ts">
import { ref, watchEffect } from "vue";
import LoginView from "./components/LoginView.vue";
import TopBar from "./components/TopBar.vue";
import HeroCarousel from "./components/HeroCarousel.vue";
import NplCard from "./components/NplCard.vue";
import type { HeroMetric, KolektibilitasRow, UserSession } from "./types/prisma";

const isDark = ref(true);
const session = ref<UserSession | null>(null);
const showProfileNotice = ref(false);

watchEffect(() => {
  document.documentElement.setAttribute("data-theme", isDark.value ? "dark" : "light");
});

const heroMetrics: HeroMetric[] = [
  {
    id: "baki-debet",
    label: "Total Baki Debet",
    nilaiUtama: "Rp 10.555.772.979",
    vsBlnLalu: "-3,30% (-Rp 359,9 Jt)",
    vsThnLalu: "-2,05% (-Rp 220,4 Jt)",
    realisasiBruto: "Rp 29.895.000",
    realisasiNetto: "-Rp 27.547.260",
    targetLabel: "Target RBB: Rp 12,42 M",
    targetPct: 85.0
  },
  {
    id: "kualitas-kredit",
    label: "Rasio Kesehatan Portofolio",
    nilaiUtama: "RR 88,14%",
    vsBlnLalu: "+0,12%",
    vsThnLalu: "+1,05%",
    realisasiBruto: "LAR 24,37%",
    realisasiNetto: "NPL 2,12%",
    targetLabel: "Batas NPL Sehat: ≤ 5,0%",
    targetPct: 42.4
  }
];

const nplRows: KolektibilitasRow[] = [
  { kode: "1", label: "Lancar", nominal: "Rp 9,30 M", persen: 88.14, delta: "↓ 0,03%", warnaDot: "#4ade80", arahDelta: "down" },
  { kode: "2", label: "Dalam Perhatian Khusus", nominal: "Rp 1,03 M", persen: 9.74, delta: "↓ 0,05%", warnaDot: "#facc15", arahDelta: "down" },
  { kode: "3", label: "Kurang Lancar", nominal: "Rp 0", persen: 0.0, delta: "= 0,00%", warnaDot: "#fb923c", arahDelta: "flat" },
  { kode: "4", label: "Diragukan", nominal: "Rp 119,2 Jt", persen: 1.13, delta: "↑ 0,04%", warnaDot: "#f87171", arahDelta: "up" },
  { kode: "5", label: "Macet", nominal: "Rp 104,2 Jt", persen: 0.99, delta: "↑ 0,03%", warnaDot: "#ef4444", arahDelta: "up" }
];
</script>

<template>
  <LoginView v-if="!session" @authenticated="session = $event" />

  <div v-else class="app-shell">
    <TopBar
      :cabang="session.cabang"
      :notif-count="4"
      :is-dark="isDark"
      @toggle-theme="isDark = !isDark"
      @open-profile="showProfileNotice = !showProfileNotice"
    />

    <main class="main-container">
      <div class="greeting">
        <span class="status-dot" />
        <span>Selamat Malam, <strong>{{ session.nama }}</strong></span>
      </div>

      <div v-if="showProfileNotice" class="profile-banner">
        <span>Sinkronisasi database &amp; keluar akun ditempatkan rapi di panel Profil.</span>
        <button type="button" class="btn-logout" @click="session = null">Keluar</button>
      </div>

      <HeroCarousel :items="heroMetrics" />
      <NplCard :npl-gross="2.12" :rows="nplRows" />
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100dvh;
  padding-bottom: max(24px, var(--safe-bottom));
}

.main-container {
  max-width: 1120px;
  margin: 0 auto;
  padding: 16px;
}

.greeting {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  margin-bottom: 14px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #22c55e;
}

.profile-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  margin-bottom: 14px;
  border-radius: 14px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  font-size: 12.5px;
}

.btn-logout {
  border: 1px solid var(--border-hairline);
  background: transparent;
  color: var(--text-primary);
  border-radius: 10px;
  padding: 6px 12px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
</style>
