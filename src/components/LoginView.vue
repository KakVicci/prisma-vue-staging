<script setup lang="ts">
import { ref } from "vue";
import { enterDemoSession, loginLive } from "../stores/prismaStore";

function readRememberedNip(): string {
  try {
    return localStorage.getItem("prismaRememberedNip") || "";
  } catch {
    return "";
  }
}

const remembered = readRememberedNip();
const nip = ref(remembered);
const passcode = ref("");
const rememberNip = ref(Boolean(remembered));
const loading = ref(false);
const errorMsg = ref("");

async function handleSubmit() {
  if (!nip.value.trim() || !passcode.value.trim()) {
    errorMsg.value = "NIP dan Passcode wajib diisi.";
    return;
  }
  errorMsg.value = "";
  loading.value = true;
  try {
    await loginLive(nip.value.trim(), passcode.value.trim(), rememberNip.value);
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : "Gagal masuk ke PRISMA.";
  } finally {
    loading.value = false;
  }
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
          <span>NIP / Username</span>
          <input
            v-model="nip"
            type="text"
            autocomplete="username"
            placeholder="Masukkan NIP"
            required
          />
        </label>

        <label class="field">
          <span>Passcode</span>
          <input
            v-model="passcode"
            type="password"
            autocomplete="current-password"
            placeholder="Masukkan Passcode"
            required
          />
        </label>

        <label class="remember-row">
          <input v-model="rememberNip" type="checkbox" />
          <span>Ingat NIP saya di perangkat ini</span>
        </label>

        <p v-if="errorMsg" class="error-text" role="alert">{{ errorMsg }}</p>

        <button type="submit" class="btn-primary" :disabled="loading">
          {{ loading ? "Memverifikasi ke Code.gs..." : "Masuk ke PRISMA" }}
        </button>

        <button type="button" class="btn-ghost" :disabled="loading" @click="enterDemoSession">
          Buka Pratinjau (Mode Demo)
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

.remember-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--text-secondary);
  cursor: pointer;
}

.error-text {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(220, 38, 38, 0.12);
  color: #ef4444;
  font-size: 12.5px;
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

.btn-primary:disabled {
  opacity: 0.6;
  cursor: wait;
}

.btn-ghost {
  border: 1px solid var(--border-hairline);
  background: transparent;
  color: var(--text-primary);
}
</style>
