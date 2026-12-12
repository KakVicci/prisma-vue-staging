<script setup lang="ts">
import { ref } from "vue";
import PrismaIcon from "./PrismaIcon.vue";
import { rpcUbahPasscode } from "../services/gasClient";
import {
  datasetCounts,
  logoutSession,
  prismaStore,
  setTheme,
  syncDatabase
} from "../stores/prismaStore";

const passLama = ref("");
const passBaru = ref("");
const passKonfirmasi = ref("");
const isSaving = ref(false);
const passFeedback = ref<{ type: "ok" | "err"; text: string } | null>(null);

async function submitPasscode() {
  passFeedback.value = null;

  if (!passLama.value || !passBaru.value) {
    passFeedback.value = { type: "err", text: "Passcode lama dan baru wajib diisi." };
    return;
  }
  if (passBaru.value.length < 4) {
    passFeedback.value = { type: "err", text: "Passcode baru minimal 4 karakter." };
    return;
  }
  if (passBaru.value !== passKonfirmasi.value) {
    passFeedback.value = { type: "err", text: "Konfirmasi passcode baru tidak cocok." };
    return;
  }
  if (passBaru.value === passLama.value) {
    passFeedback.value = { type: "err", text: "Passcode baru harus berbeda dari passcode lama." };
    return;
  }
  if (prismaStore.session?.isDemo) {
    passFeedback.value = { type: "err", text: "Ubah passcode hanya tersedia pada sesi login live." };
    return;
  }

  isSaving.value = true;
  try {
    const res = await rpcUbahPasscode(
      prismaStore.session?.nip || "",
      passLama.value,
      passBaru.value,
      prismaStore.session?.token
    );
    if (res && res.status === false) {
      passFeedback.value = { type: "err", text: res.pesan || "Gagal mengubah passcode." };
    } else {
      passFeedback.value = {
        type: "ok",
        text: res?.pesan || "Passcode berhasil diperbarui di server."
      };
      passLama.value = "";
      passBaru.value = "";
      passKonfirmasi.value = "";
    }
  } catch (err) {
    passFeedback.value = {
      type: "err",
      text: err instanceof Error ? err.message : "Gagal menghubungi server."
    };
  } finally {
    isSaving.value = false;
  }
}
</script>

<template>
  <section class="settings-wrap">
    <div class="settings-grid">
      <div class="card">
        <div class="card-title">Tampilan &amp; Tema</div>
        <p class="sub">Pilih tema Editorial Monokrom PRISMA untuk kenyamanan kerja siang atau malam.</p>
        <div class="theme-row">
          <button
            type="button"
            class="theme-btn"
            :class="{ active: !prismaStore.isDark }"
            @click="setTheme(false)"
          >
            <PrismaIcon name="sun" :size="15" />
            <span>Mode Terang</span>
          </button>
          <button
            type="button"
            class="theme-btn"
            :class="{ active: prismaStore.isDark }"
            @click="setTheme(true)"
          >
            <PrismaIcon name="moon" :size="15" />
            <span>Mode Gelap</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Sesi &amp; Sinkronisasi Database</div>
        <div class="meta-grid tabular-num">
          <div class="meta-box">
            <span>Pengguna</span>
            <strong>{{ prismaStore.session?.nama }}</strong>
          </div>
          <div class="meta-box">
            <span>NIP / Role</span>
            <strong>{{ prismaStore.session?.nip }} • {{ prismaStore.session?.role }}</strong>
          </div>
          <div class="meta-box">
            <span>Cabang Akses</span>
            <strong>{{ prismaStore.session?.cabangAkses }}</strong>
          </div>
          <div class="meta-box">
            <span>Dataset Aktif</span>
            <strong>{{ datasetCounts.debitur }} Debitur • {{ datasetCounts.pipeline }} Pipeline</strong>
          </div>
        </div>

        <div class="action-row">
          <button
            type="button"
            class="btn-primary"
            :disabled="prismaStore.syncStatus === 'syncing'"
            @click="syncDatabase(true)"
          >
            <PrismaIcon name="sync" :size="14" />
            <span>{{ prismaStore.syncStatus === "syncing" ? "Menyinkronkan..." : "Sinkronkan DB Sekarang" }}</span>
          </button>
          <button type="button" class="btn-outline" @click="logoutSession()">
            Keluar Sesi
          </button>
        </div>
        <div v-if="prismaStore.syncMessage" class="sync-note">{{ prismaStore.syncMessage }}</div>
      </div>

      <div class="card full-span">
        <div class="card-title">Ubah Passcode Login</div>
        <form class="pass-form" @submit.prevent="submitPasscode">
          <label class="field-group">
            <span>Passcode Lama</span>
            <input v-model="passLama" type="password" class="field-input" autocomplete="current-password" />
          </label>
          <label class="field-group">
            <span>Passcode Baru</span>
            <input v-model="passBaru" type="password" class="field-input" autocomplete="new-password" />
          </label>
          <label class="field-group">
            <span>Konfirmasi Passcode Baru</span>
            <input v-model="passKonfirmasi" type="password" class="field-input" autocomplete="new-password" />
          </label>
          <div class="pass-action">
            <button type="submit" class="btn-primary" :disabled="isSaving">
              {{ isSaving ? "Menyimpan..." : "Simpan Passcode Baru" }}
            </button>
          </div>
        </form>

        <div v-if="passFeedback" class="feedback" :class="passFeedback.type">
          {{ passFeedback.text }}
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.settings-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sub {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.settings-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 860px) {
  .settings-grid {
    grid-template-columns: 1fr 1.2fr;
  }

  .full-span {
    grid-column: 1 / -1;
  }
}

.card {
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: 18px;
  padding: 18px;
  box-shadow: var(--shadow-soft);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.card-title {
  font-size: 14.5px;
  font-weight: 700;
}

.theme-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.theme-btn {
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  cursor: pointer;
}

.theme-btn.active {
  background: var(--text-primary);
  color: var(--bg-page);
  border-color: var(--text-primary);
}

.meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.meta-box {
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--bg-surface-soft);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.meta-box span {
  font-size: 11px;
  color: var(--text-secondary);
}

.meta-box strong {
  font-size: 13px;
}

.action-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.btn-primary {
  padding: 10px 16px;
  border-radius: 12px;
  border: none;
  background: var(--text-primary);
  color: var(--bg-page);
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-outline {
  padding: 10px 16px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: transparent;
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.sync-note {
  font-size: 12.5px;
  color: var(--text-secondary);
}

.pass-form {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

@media (min-width: 720px) {
  .pass-form {
    grid-template-columns: repeat(3, 1fr);
    align-items: end;
  }

  .pass-action {
    grid-column: 1 / -1;
  }
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.field-input {
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13.5px;
}

.feedback {
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 13px;
}

.feedback.ok {
  background: color-mix(in srgb, #22c55e 14%, transparent);
  border: 1px solid color-mix(in srgb, #22c55e 35%, transparent);
}

.feedback.err {
  background: color-mix(in srgb, #ef4444 14%, transparent);
  border: 1px solid color-mix(in srgb, #ef4444 35%, transparent);
}
</style>
