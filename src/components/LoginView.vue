<script setup lang="ts">
import { ref } from "vue";
import { loginPrisma } from "../services/api";
import type { UserSession } from "../types/prisma";

const emit = defineEmits<{
  (e: "authenticated", session: UserSession): void;
}>();

const username = ref("");
const password = ref("");
const loading = ref(false);
const errorMsg = ref("");

async function handleSubmit() {
  errorMsg.value = "";
  loading.value = true;
  try {
    const session = await loginPrisma(username.value.trim(), password.value);
    emit("authenticated", session);
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : "Gagal masuk ke PRISMA";
  } finally {
    loading.value = false;
  }
}

function enterDemoMode() {
  emit("authenticated", {
    username: "demo",
    nama: "Achmad Dzulfikar",
    jabatan: "Kepala Seksi Kredit",
    cabang: "Gondang"
  });
}
</script>

<template>
  <main class="login-shell">
    <section class="login-card">
      <div class="login-eyebrow">PT BANK BPR JATIM (PERSERODA) • CABANG 016</div>
      <h1>PRISMA</h1>
      <p class="login-sub">Monitoring Kredit, Kolektibilitas, dan Rute Lapangan</p>

      <form class="login-form" @submit.prevent="handleSubmit">
        <label class="field">
          <span>Username</span>
          <input v-model="username" type="text" autocomplete="username" required />
        </label>

        <label class="field">
          <span>Kata Sandi</span>
          <input v-model="password" type="password" autocomplete="current-password" required />
        </label>

        <p v-if="errorMsg" class="error-text">{{ errorMsg }}</p>

        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? "Memeriksa akun..." : "Masuk ke PRISMA" }}
        </button>

        <button type="button" class="btn-ghost" @click="enterDemoMode">
          Buka Pratinjau Dashboard (Mode Demo)
        </button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.login-shell {
  min-height: 100dvh;
  padding: max(24px, var(--safe-top)) 16px max(24px, var(--safe-bottom));
  display: grid;
  place-items: center;
}

.login-card {
  width: 100%;
  max-width: 400px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 24px;
  padding: 28px 24px;
}

.login-eyebrow {
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

h1 {
  margin: 0 0 6px;
  font-size: 26px;
  letter-spacing: 0.04em;
}

.login-sub {
  margin: 0 0 22px;
  font-size: 13px;
  color: var(--text-secondary);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
}

.field input {
  height: 44px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 14px;
}

.error-text {
  margin: 0;
  font-size: 12.5px;
  color: #dc2626;
}

.btn-primary,
.btn-ghost {
  height: 44px;
  border-radius: 12px;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary {
  border: none;
  background: var(--text-primary);
  color: var(--bg-page);
}

.btn-ghost {
  border: 1px solid var(--border-hairline);
  background: transparent;
  color: var(--text-primary);
}
</style>
