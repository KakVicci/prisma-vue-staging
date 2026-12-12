<script setup lang="ts">
import { computed, ref } from "vue";
import loginDayBg from "../assets/login-gedung-day.webp";
import loginNightBg from "../assets/login-gedung-night.webp";
import prismaLogo from "../assets/favicon.svg";
import PrismaIcon from "./PrismaIcon.vue";
import {
  enterDemoSession,
  loginLive,
  prismaStore,
  setTheme
} from "../stores/prismaStore";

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
const showPass = ref(false);
const capsLockOn = ref(false);
const loading = ref(false);
const errorMsg = ref("");

const bgImageStyle = computed(() => ({
  backgroundImage: `url(${prismaStore.isDark ? loginNightBg : loginDayBg})`
}));

function checkCaps(e: KeyboardEvent) {
  capsLockOn.value = Boolean(e.getModifierState && e.getModifierState("CapsLock"));
}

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
  <main class="login-backdrop" :style="bgImageStyle">
    <div class="login-scrim" />

    <div class="login-stage">
      <section class="login-card" aria-label="Form Login PRISMA">
        <div class="card-top">
          <div class="brand-lockup">
            <img :src="prismaLogo" alt="PRISMA" class="brand-logo" />
            <div>
              <div class="brand-name-row">
                <span class="brand-name">PRISMA</span>
                <span class="version-pill">v3.0</span>
              </div>
              <div class="brand-credit">BY ACHMAD DZULFIKAR</div>
            </div>
          </div>

          <div class="theme-pill" role="radiogroup" aria-label="Pilih tema terang atau gelap">
            <button
              type="button"
              class="theme-opt"
              :class="{ active: !prismaStore.isDark }"
              title="Mode Terang"
              aria-label="Mode Terang"
              @click="setTheme(false)"
            >
              <PrismaIcon name="sun" :size="14" />
            </button>
            <button
              type="button"
              class="theme-opt"
              :class="{ active: prismaStore.isDark }"
              title="Mode Gelap"
              aria-label="Mode Gelap"
              @click="setTheme(true)"
            >
              <PrismaIcon name="moon" :size="14" />
            </button>
          </div>
        </div>

        <div class="card-heading">
          <h1>Portal Kredit PRISMA</h1>
          <p>Sistem pemantauan kredit, kolektibilitas, dan administrasi cabang.</p>
        </div>

        <form class="login-form" @submit.prevent="handleSubmit">
          <label class="field">
            <span class="field-label">Nomor Induk Pegawai (NIP)</span>
            <div class="input-wrap">
              <span class="input-icon">
                <PrismaIcon name="badge" :size="16" />
              </span>
              <input
                v-model="nip"
                type="text"
                autocomplete="username"
                placeholder="Masukkan NIP petugas"
                required
              />
            </div>
          </label>

          <label class="field">
            <span class="field-label-row">
              <span class="field-label">Passcode</span>
              <span v-if="capsLockOn" class="caps-note">Caps Lock aktif</span>
            </span>
            <div class="input-wrap">
              <span class="input-icon">
                <PrismaIcon name="lock" :size="16" />
              </span>
              <input
                v-model="passcode"
                :type="showPass ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="••••••••"
                required
                @keyup="checkCaps"
              />
              <button
                type="button"
                class="pass-toggle"
                :aria-label="showPass ? 'Sembunyikan passcode' : 'Tampilkan passcode'"
                @click="showPass = !showPass"
              >
                <PrismaIcon :name="showPass ? 'eye-off' : 'eye'" :size="16" />
              </button>
            </div>
          </label>

          <label class="remember-row">
            <input v-model="rememberNip" type="checkbox" />
            <span>Ingat NIP di perangkat ini</span>
          </label>

          <p v-if="errorMsg" class="error-box" role="alert">{{ errorMsg }}</p>

          <button type="submit" class="btn-submit" :disabled="loading">
            <span>{{ loading ? "Memverifikasi ke Code.gs..." : "Masuk" }}</span>
            <PrismaIcon v-if="!loading" name="arrow-right" :size="16" />
          </button>

          <button type="button" class="btn-demo" :disabled="loading" @click="enterDemoSession">
            Pratinjau Mode Demo
          </button>
        </form>

        <footer class="security-foot">
          <span class="sec-left">
            <PrismaIcon name="shield" :size="13" class="sec-icon" />
            Sesi Internal Terenkripsi
          </span>
          <span class="sec-right">PT Bank BPR Jatim • Cab. Tulungagung</span>
        </footer>
      </section>
    </div>
  </main>
</template>

<style scoped>
.login-backdrop {
  position: relative;
  min-height: 100dvh;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(20px, var(--safe-top)) 16px max(20px, var(--safe-bottom));
}

.login-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(9, 10, 15, 0.14) 0%,
    rgba(9, 10, 15, 0.28) 55%,
    rgba(9, 10, 15, 0.52) 100%
  );
  pointer-events: none;
}

.login-stage {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1180px;
  display: flex;
  justify-content: center;
}

@media (min-width: 960px) {
  .login-stage {
    justify-content: flex-end;
    padding-right: 24px;
  }
}

.login-card {
  width: 100%;
  max-width: 424px;
  padding: 26px 24px 20px;
  border-radius: 24px;
  background: color-mix(in srgb, var(--bg-surface) 92%, transparent);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-float);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 22px;
}

.brand-lockup {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-logo {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  object-fit: cover;
  flex-shrink: 0;
}

.brand-name-row {
  display: flex;
  align-items: center;
  gap: 7px;
}

.brand-name {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.version-pill {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  border: 1px solid var(--border-hairline);
  color: var(--text-secondary);
}

.brand-credit {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
  margin-top: 1px;
}

.theme-pill {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  border: 1px solid var(--border-hairline);
  gap: 2px;
}

.theme-opt {
  width: 30px;
  height: 28px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.theme-opt.active {
  background: var(--text-primary);
  color: var(--bg-page);
}

.card-heading {
  margin-bottom: 20px;
}

.card-heading h1 {
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.03em;
}

.card-heading p {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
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
}

.field-label-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.field-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.caps-note {
  font-size: 11px;
  font-weight: 600;
  color: #f59e0b;
}

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 13px;
  color: var(--text-secondary);
  display: inline-flex;
  pointer-events: none;
}

.input-wrap input {
  width: 100%;
  height: 44px;
  padding: 0 42px 0 40px;
  border-radius: 12px;
  border: 1px solid var(--border-strong);
  background: color-mix(in srgb, var(--bg-page) 86%, transparent);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 14px;
}

.pass-toggle {
  position: absolute;
  right: 8px;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.remember-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--text-secondary);
  cursor: pointer;
}

.error-box {
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: color-mix(in srgb, #ef4444 14%, transparent);
  border: 1px solid color-mix(in srgb, #ef4444 35%, transparent);
  color: #ef4444;
  font-size: 12.5px;
  line-height: 1.45;
}

.btn-submit {
  height: 46px;
  border-radius: 12px;
  border: none;
  background: var(--text-primary);
  color: var(--bg-page);
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
}

.btn-submit:disabled {
  opacity: 0.6;
  cursor: wait;
}

.btn-demo {
  height: 36px;
  border-radius: 10px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-demo:hover {
  color: var(--text-primary);
}

.security-foot {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--border-hairline);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
  color: var(--text-secondary);
}

.sec-left {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.sec-icon {
  color: #22c55e;
}
</style>
