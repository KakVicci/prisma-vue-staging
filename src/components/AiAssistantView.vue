<script setup lang="ts">
import { ref } from "vue";
import { liveDashboardData, prismaStore } from "../stores/prismaStore";
import { rpcPanggilAI } from "../services/gasClient";

interface ChatTurn {
  id: number;
  role: "user" | "assistant";
  text: string;
}

const input = ref("");
const sending = ref(false);
const messages = ref<ChatTurn[]>([
  {
    id: 1,
    role: "assistant",
    text: "Halo! Saya Asisten AI PRISMA. Pilih prompt cepat di bawah atau ketik pertanyaan tentang portofolio, penagihan, atau surat nasabah."
  }
]);

const quickPrompts = [
  "Buatkan 3 prioritas tindakan penagihan hari ini berdasarkan posisi NPL & H-0 saat ini.",
  "Buatkan draft pesan WhatsApp penagihan sopan untuk debitur DPK menunggak 1 bulan.",
  "Berikan strategi menekan rekening L3 agar tidak masuk NPL akhir bulan."
];

async function kirim(teksOverride?: string) {
  const prompt = (teksOverride ?? input.value).trim();
  if (!prompt || sending.value) return;
  input.value = "";
  messages.value.push({ id: Date.now(), role: "user", text: prompt });
  sending.value = true;

  const d = liveDashboardData.value;
  const konteks = `[Konteks Cabang ${prismaStore.selectedCabang}: NPL ${d.nplGross.toFixed(2)}%, H-0 ${d.countH0} rek, Downgrade ${d.downgradeCount} rek]\n\n${prompt}`;

  try {
    if (prismaStore.session?.isDemo) {
      messages.value.push({
        id: Date.now() + 1,
        role: "assistant",
        text: "Mode Demo aktif — login menggunakan akun PRISMA asli untuk terhubung langsung ke panggilAI di Code.gs."
      });
    } else {
      const res = await rpcPanggilAI(
        konteks,
        {
          nama: prismaStore.session?.nama || "Petugas",
          nip: prismaStore.session?.nip || "",
          cabang: prismaStore.selectedCabang,
          tipeUser: prismaStore.session?.tipeUser || "basic"
        },
        prismaStore.session?.token
      );
      const reply =
        typeof res === "string"
          ? res
          : String((res as Record<string, unknown>)?.jawaban || (res as Record<string, unknown>)?.text || (res as Record<string, unknown>)?.pesan || JSON.stringify(res));
      messages.value.push({ id: Date.now() + 1, role: "assistant", text: reply });
    }
  } catch (err) {
    messages.value.push({
      id: Date.now() + 1,
      role: "assistant",
      text: `Gagal menghubungi AI: ${err instanceof Error ? err.message : "Error tidak diketahui"}`
    });
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <section class="ai-card">
    <header class="ai-head">
      <h2>✦ Asisten AI PRISMA</h2>
      <span class="badge">{{ (prismaStore.session?.tipeUser || "basic").toUpperCase() }}</span>
    </header>

    <div class="quick-row">
      <button v-for="q in quickPrompts" :key="q" type="button" class="quick-btn" @click="kirim(q)">
        {{ q }}
      </button>
    </div>

    <div class="chat-stream">
      <div v-for="m in messages" :key="m.id" class="bubble" :class="m.role">
        <pre class="bubble-text">{{ m.text }}</pre>
      </div>
      <div v-if="sending" class="bubble assistant">Menyusun jawaban...</div>
    </div>

    <form class="chat-form" @submit.prevent="kirim()">
      <input
        v-model="input"
        type="text"
        placeholder="Tanya analisa kredit, draft WA, atau strategi NPL..."
        :disabled="sending"
      />
      <button type="submit" :disabled="sending || !input.trim()">Kirim</button>
    </form>
  </section>
</template>

<style scoped>
.ai-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  border-radius: 20px;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
}

.ai-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ai-head h2 {
  margin: 0;
  font-size: 16px;
}

.badge {
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--bg-surface-soft);
  font-size: 11px;
  font-weight: 700;
}

.quick-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-btn {
  padding: 7px 11px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 11.5px;
  text-align: left;
  cursor: pointer;
}

.chat-stream {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 240px;
  max-height: 52dvh;
  overflow-y: auto;
  padding: 12px;
  border-radius: 14px;
  background: var(--bg-page);
  border: 1px solid var(--border-hairline);
}

.bubble {
  max-width: 88%;
  padding: 10px 13px;
  border-radius: 14px;
  font-size: 13px;
  line-height: 1.5;
}

.bubble.user {
  align-self: flex-end;
  background: var(--text-primary);
  color: var(--bg-page);
}

.bubble.assistant {
  align-self: flex-start;
  background: var(--bg-surface);
  border: 1px solid var(--border-hairline);
}

.bubble-text {
  margin: 0;
  font-family: inherit;
  white-space: pre-wrap;
  word-break: break-word;
}

.chat-form {
  display: flex;
  gap: 8px;
}

.chat-form input {
  flex: 1;
  height: 42px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid var(--border-hairline);
  background: var(--bg-page);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 13px;
}

.chat-form button {
  height: 42px;
  padding: 0 18px;
  border-radius: 12px;
  border: none;
  background: var(--text-primary);
  color: var(--bg-page);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
</style>
