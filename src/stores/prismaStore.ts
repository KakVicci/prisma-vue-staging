import { reactive, computed } from "vue";
import {
  getCurrentBulanTahun,
  rpcGetBootstrap,
  rpcGetCollectionData,
  rpcGetExecutiveDashboard,
  rpcVerifikasiLogin
} from "../services/gasClient";
import type {
  BootstrapRpcResponse,
  PrismaModuleId,
  PrismaNavItem,
  UserSession
} from "../types/prisma";

export const PRISMA_NAV_ITEMS: PrismaNavItem[] = [
  { id: "dashboard", label: "Dashboard", group: "Utama", fase: 2, icon: "◫" },
  { id: "collection", label: "Nominatif & Collection", group: "Kredit & Collection", fase: 3, icon: "▤" },
  { id: "potensi", label: "Potensi Kredit", group: "Kredit & Collection", fase: 4, icon: "◎" },
  { id: "estimasi-npl", label: "Pantau Kolektibilitas", group: "Kredit & Collection", fase: 4, icon: "◬" },
  { id: "pipeline", label: "Pipeline Kredit", group: "Kredit & Collection", fase: 4, icon: "▥" },
  { id: "simulasi", label: "Simulasi Kredit", group: "Operasional", fase: 5, icon: "⊞" },
  { id: "restrukturisasi", label: "Restrukturisasi", group: "Operasional", fase: 5, icon: "↻" },
  { id: "rute", label: "Rute Lapangan", group: "Operasional", fase: 5, icon: "⌖" },
  { id: "ai", label: "Asisten AI", group: "Operasional", fase: 5, icon: "✦" },
  { id: "administrasi", label: "Administrasi & DocStudio", group: "Operasional", fase: 5, icon: "⎙" },
  { id: "settings", label: "Pengaturan", group: "Operasional", fase: 5, icon: "⚙" }
];

function safeGet(key: string, fallback = ""): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function safeSet(key: string, val: string) {
  try {
    localStorage.setItem(key, val);
  } catch {
    // ignore storage quota errors
  }
}

function safeRemove(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function restoreSession(): UserSession | null {
  const nama = safeGet("kredoUser").trim();
  const token = safeGet("kredoToken").trim();
  if (!nama) return null;
  return {
    nip: safeGet("kredoNip", nama),
    nama,
    jabatan: safeGet("kredoJabatan", "Account Officer"),
    role: safeGet("kredoRole", "AO"),
    cabangAkses: safeGet("kredoCabangAkses", "ALL") || "ALL",
    tipeUser: safeGet("kredoTipeUser") === "pro" ? "pro" : "basic",
    token,
    isDemo: token === "DEMO_LOCAL"
  };
}

export const prismaStore = reactive({
  session: restoreSession() as UserSession | null,
  activeModule: "dashboard" as PrismaModuleId,
  isDark: safeGet("prismaVueTheme", "dark") !== "light",
  selectedCabang: safeGet("kredoSelectedCabang", "ALL") || "ALL",
  availableCabang: ["ALL", "016 - Tulungagung"] as string[],
  syncStatus: "idle" as "idle" | "syncing" | "success" | "error",
  syncMessage: "",
  lastSyncedAt: "",
  profileModalOpen: false,
  mobileMoreOpen: false,
  // Live data buckets from Code.gs (siap dipakai langsung di Fase 2–5)
  execDash: null as Record<string, unknown> | null,
  collectionRows: [] as unknown[][],
  pipelineItems: [] as unknown[],
  janjiItems: [] as unknown[],
  logTagihMap: {} as Record<string, unknown>
});

export const datasetCounts = computed(() => ({
  debitur: Math.max(0, prismaStore.collectionRows.length > 1 ? prismaStore.collectionRows.length - 1 : 0),
  pipeline: prismaStore.pipelineItems.length,
  janji: prismaStore.janjiItems.length,
  logTagih: Object.keys(prismaStore.logTagihMap || {}).length
}));

function applyBootstrapPayload(boot: BootstrapRpcResponse) {
  if (boot.execDash) prismaStore.execDash = boot.execDash;
  if (Array.isArray(boot.pipeline)) prismaStore.pipelineItems = boot.pipeline;
  if (Array.isArray(boot.janji)) prismaStore.janjiItems = boot.janji;
  if (boot.logTagihMap && typeof boot.logTagihMap === "object") {
    prismaStore.logTagihMap = boot.logTagihMap;
  }
  if (Array.isArray(boot.collectionData) && boot.collectionData.length > 1) {
    prismaStore.collectionRows = boot.collectionData;
  }
  const now = new Date();
  prismaStore.lastSyncedAt = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
}

export function setTheme(dark: boolean) {
  prismaStore.isDark = dark;
  safeSet("prismaVueTheme", dark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}

export function toggleTheme() {
  setTheme(!prismaStore.isDark);
}

export function setActiveModule(id: PrismaModuleId) {
  prismaStore.activeModule = id;
  prismaStore.mobileMoreOpen = false;
}

export function setSelectedCabang(cab: string) {
  prismaStore.selectedCabang = cab;
  safeSet("kredoSelectedCabang", cab);
}

export async function loginLive(nip: string, passcode: string, rememberNip: boolean) {
  const bulan = getCurrentBulanTahun();
  const res = await rpcVerifikasiLogin(nip, passcode, bulan);
  if (!res || !res.status) {
    throw new Error(res?.pesan || "NIP atau Passcode tidak sesuai.");
  }

  const nama = String(res.namaAO || res.nama || nip);
  const token = String(res.token || "");
  const cabang = String(res.kodeCabang || res.cabang || "ALL");
  const tipeUser: "pro" | "basic" = String(res.tipeUser || "").toLowerCase().trim() === "pro" ? "pro" : "basic";

  safeSet("kredoUser", nama);
  safeSet("kredoNip", String(res.nip || nip));
  safeSet("kredoJabatan", String(res.jabatan || "Account Officer"));
  safeSet("kredoRole", String(res.roleLevel || res.role || "AO"));
  safeSet("kredoCabangAkses", cabang);
  safeSet("kredoSelectedCabang", cabang);
  safeSet("kredoToken", token);
  safeSet("kredoTipeUser", tipeUser);
  if (rememberNip) safeSet("prismaRememberedNip", String(res.nip || nip));
  else safeRemove("prismaRememberedNip");

  prismaStore.session = {
    nip: String(res.nip || nip),
    nama,
    jabatan: String(res.jabatan || "Account Officer"),
    role: String(res.roleLevel || res.role || "AO"),
    cabangAkses: cabang,
    tipeUser,
    token,
    isDemo: false
  };
  prismaStore.selectedCabang = cabang;

  if (res.bootstrapData && res.bootstrapData.status) {
    applyBootstrapPayload(res.bootstrapData);
    prismaStore.syncStatus = "success";
    prismaStore.syncMessage = "Data live tersinkronisasi saat login.";
  } else {
    void syncDatabase(false);
  }
}

export function enterDemoSession() {
  prismaStore.session = {
    nip: "DEMO-016",
    nama: "Achmad Dzulfikar",
    jabatan: "Kepala Seksi Kredit",
    role: "ADMIN",
    cabangAkses: "Gondang",
    tipeUser: "pro",
    token: "DEMO_LOCAL",
    isDemo: true
  };
  prismaStore.selectedCabang = "Gondang";
  prismaStore.syncStatus = "success";
  prismaStore.syncMessage = "Mode Demo aktif (data contoh lokal).";
  prismaStore.lastSyncedAt = "Demo";
}

export async function syncDatabase(forceRefresh = true) {
  if (!prismaStore.session) return;
  if (prismaStore.session.isDemo) {
    prismaStore.syncStatus = "success";
    prismaStore.syncMessage = "Mode Demo: data lokal diperbarui.";
    prismaStore.lastSyncedAt = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
    return;
  }

  prismaStore.syncStatus = "syncing";
  prismaStore.syncMessage = "Menyinkronkan data dari Google Sheets...";
  try {
    const bulan = getCurrentBulanTahun();
    const boot = await rpcGetBootstrap(bulan, prismaStore.session.token);
    if (boot && boot.status) {
      applyBootstrapPayload(boot);
    }
    if (prismaStore.collectionRows.length <= 1) {
      const coll = await rpcGetCollectionData(prismaStore.session.token);
      if (Array.isArray(coll) && coll.length > 1) {
        prismaStore.collectionRows = coll;
      }
    }
    if (forceRefresh) {
      const exec = await rpcGetExecutiveDashboard(true, prismaStore.session.token);
      if (exec) prismaStore.execDash = exec;
    }
    prismaStore.syncStatus = "success";
    prismaStore.syncMessage = `Sinkronisasi berhasil (${datasetCounts.value.debitur} debitur).`;
  } catch (err) {
    prismaStore.syncStatus = "error";
    prismaStore.syncMessage = err instanceof Error ? err.message : "Gagal menyinkronkan data.";
  }
}

export function logoutSession() {
  ["kredoUser", "kredoNip", "kredoJabatan", "kredoRole", "kredoCabangAkses", "kredoToken", "kredoTipeUser"].forEach(
    safeRemove
  );
  prismaStore.session = null;
  prismaStore.profileModalOpen = false;
  prismaStore.mobileMoreOpen = false;
  prismaStore.syncStatus = "idle";
  prismaStore.syncMessage = "";
  prismaStore.execDash = null;
  prismaStore.collectionRows = [];
  prismaStore.pipelineItems = [];
  prismaStore.janjiItems = [];
  prismaStore.logTagihMap = {};
}
