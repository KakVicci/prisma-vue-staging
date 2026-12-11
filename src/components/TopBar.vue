<script setup lang="ts">
defineProps<{
  cabang: string;
  notifCount: number;
  isDark: boolean;
}>();

defineEmits<{
  (e: "toggle-theme"): void;
  (e: "open-profile"): void;
}>();
</script>

<template>
  <header class="top-bar">
    <div class="top-bar-inner">
      <div class="left-group">
        <span class="brand-mark">PRISMA</span>
        <span class="branch-pill">{{ cabang }}</span>
      </div>

      <div class="right-group">
        <button
          type="button"
          class="icon-btn"
          :aria-label="isDark ? 'Mode Terang' : 'Mode Gelap'"
          @click="$emit('toggle-theme')"
        >
          {{ isDark ? "☀" : "☾" }}
        </button>

        <button type="button" class="icon-btn notif-btn" aria-label="Notifikasi">
          🔔
          <span v-if="notifCount > 0" class="notif-badge tabular-num">{{ notifCount }}</span>
        </button>

        <button
          type="button"
          class="icon-btn"
          aria-label="Profil & Sinkronisasi"
          @click="$emit('open-profile')"
        >
          👤
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
/* CSS otomatis terisolasi ke TopBar.vue — aman dari konflik & 0 !important */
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
  max-width: 1120px;
  margin: 0 auto;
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

.branch-pill {
  padding: 5px 12px;
  border-radius: 999px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  font-size: 12.5px;
  font-weight: 600;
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
  font-size: 15px;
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
</style>
