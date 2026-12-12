import { reactive, computed } from "vue";
import {
  getCurrentBulanTahun,
  rpcGetBootstrap,
  rpcGetCollectionData,
  rpcGetExecutiveDashboard,
  rpcVerifikasiLogin
} from "../services/gasClient";
import {
  cocokCabangAktif,
  formatRpBulat,
  formatRpRingkas,
  parseCollectionRows,
  type DebiturRecord
} from "../utils/collectionParser";
import type {
  BootstrapRpcResponse,
  HeroMetric,
  KolektibilitasRow,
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
  availableCabang: ["ALL"] as string[],
  syncStatus: "idle" as "idle" | "syncing" | "success" | "error",
  syncMessage: "",
  lastSyncedAt: "",
  profileModalOpen: false,
  mobileMoreOpen: false,
  // Live data buckets from Code.gs
  execDash: null as Record<string, unknown> | null,
  collectionRows: [] as unknown[][],
  collectionItems: [] as DebiturRecord[],
  pipelineItems: [] as unknown[],
  janjiItems: [] as Record<string, unknown>[],
  logTagihMap: {} as Record<string, unknown>
});

export const datasetCounts = computed(() => ({
  debitur: prismaStore.collectionItems.length,
  pipeline: prismaStore.pipelineItems.length,
  janji: prismaStore.janjiItems.length,
  logTagih: Object.keys(prismaStore.logTagihMap || {}).length
}));

function refreshCabangList() {
  const set = new Set<string>(["ALL"]);
  const kydObj = (prismaStore.execDash?.kyd as Record<string, unknown> | undefined) || {};
  Object.keys(kydObj).forEach((k) => {
    if (k && k !== "ALL") set.add(k);
  });
  for (const item of prismaStore.collectionItems) {
    if (item.cabang) set.add(item.cabang);
  }
  prismaStore.availableCabang = Array.from(set);
}

function setCollectionRaw(raw: unknown[][]) {
  prismaStore.collectionRows = raw;
  const parsed = parseCollectionRows(raw);
  prismaStore.collectionItems = parsed.items;
  refreshCabangList();
}

function applyBootstrapPayload(boot: BootstrapRpcResponse) {
  if (boot.execDash) prismaStore.execDash = boot.execDash;
  if (Array.isArray(boot.pipeline)) prismaStore.pipelineItems = boot.pipeline;
  if (Array.isArray(boot.janji)) {
    prismaStore.janjiItems = boot.janji as Record<string, unknown>[];
  }
  if (boot.logTagihMap && typeof boot.logTagihMap === "object") {
    prismaStore.logTagihMap = boot.logTagihMap;
  }
  if (Array.isArray(boot.collectionData) && boot.collectionData.length > 1) {
    setCollectionRaw(boot.collectionData);
  } else {
    refreshCabangList();
  }
  const now = new Date();
  prismaStore.lastSyncedAt = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB";
}

function formatTrend(cur: number, past: number, isCurrency: boolean): string {
  if (!past || past <= 0) return isCurrency ? "= 0,00% (Rp 0)" : "= 0,00%";
  const diff = cur - past;
  const pct = (Math.abs(diff) / past) * 100;
  if (Math.abs(diff) < 1 || pct < 0.005) return isCurrency ? "= 0,00% (Rp 0)" : "= 0,00%";
  const sign = diff > 0 ? "+" : "-";
  const pctStr = `${sign}${pct.toFixed(2).replace(".", ",")}%`;
  if (!isCurrency) return `${pctStr} (${sign}${Math.round(Math.abs(diff))} Rek)`;
  return `${pctStr} (${sign}${formatRpRingkas(Math.abs(diff))})`;
}

// =========================================================================
// FASE 2: Live Dashboard Computed Metrics (100% sinkron dengan script1.js)
// =========================================================================
export const liveDashboardData = computed(() => {
  const fCabang = prismaStore.selectedCabang || "ALL";
  const isDemo = Boolean(prismaStore.session?.isDemo);

  // Demo fallback jika masuk lewat Mode Demo tanpa data live
  if (isDemo && prismaStore.collectionItems.length === 0 && !prismaStore.execDash) {
    const demoHeroes: HeroMetric[] = [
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
        id: "total-debitur",
        label: "Total Debitur Aktif (NOA)",
        nilaiUtama: "1.248 Rek",
        vsBlnLalu: "+0,65% (+8 Rek)",
        vsThnLalu: "+3,14% (+38 Rek)",
        realisasiBruto: "H-0: 12 Rek",
        realisasiNetto: "H+1..3: 29 Rek",
        targetLabel: "Target RBB: 1.350 Rek",
        targetPct: 92.4
      },
      {
        id: "kualitas-kredit",
        label: "Rasio Kesehatan Portofolio",
        nilaiUtama: "RR 88,14%",
        vsBlnLalu: "LAR 24,37%",
        vsThnLalu: "NPL 2,12%",
        realisasiBruto: "Rek L3: 18 Rek",
        realisasiNetto: "Downgrade: 4 Rek",
        targetLabel: "Batas NPL Sehat: ≤ 5,0%",
        targetPct: 42.4
      }
    ];
    const demoRows: KolektibilitasRow[] = [
      { kode: "1", label: "Lancar", nominal: "Rp 9,30 M", persen: 88.14, delta: "↓ 0,03%", warnaDot: "#4ade80", arahDelta: "down" },
      { kode: "2", label: "Dalam Perhatian Khusus", nominal: "Rp 1,03 M", persen: 9.74, delta: "↓ 0,05%", warnaDot: "#facc15", arahDelta: "down" },
      { kode: "3", label: "Kurang Lancar", nominal: "Rp 0", persen: 0.0, delta: "= 0,00%", warnaDot: "#fb923c", arahDelta: "flat" },
      { kode: "4", label: "Diragukan", nominal: "Rp 119,2 Jt", persen: 1.13, delta: "↑ 0,04%", warnaDot: "#f87171", arahDelta: "up" },
      { kode: "5", label: "Macet", nominal: "Rp 104,2 Jt", persen: 0.99, delta: "↑ 0,03%", warnaDot: "#ef4444", arahDelta: "up" }
    ];
    return {
      isLive: false,
      heroMetrics: demoHeroes,
      nplGross: 2.12,
      rrVal: 88.14,
      larVal: 24.37,
      rbbNplTarget: 5.0,
      countH0: 12,
      countH3: 29,
      downgradeCount: 4,
      kolRows: demoRows,
      jatuhTempoList: [] as (DebiturRecord & { diffDays: number })[],
      wilayahStats: [
        { kecamatan: "Gondang", debitur: 412, baki: 3820000000, nplPct: 1.85 },
        { kecamatan: "Kauman", debitur: 318, baki: 2910000000, nplPct: 2.41 },
        { kecamatan: "Tulungagung", debitur: 289, baki: 2450000000, nplPct: 1.62 },
        { kecamatan: "Boyolangu", debitur: 229, baki: 1375772979, nplPct: 3.12 }
      ]
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTime = today.getTime();
  const skorKol: Record<string, number> = {
    "1": 1, L0: 1, L1: 1.5, "2": 2, L2: 2, L3: 2.5, "3": 3, "4": 4, "5": 5
  };

  let totDebitur = 0;
  let totBaki = 0;
  let bakiLancar = 0;
  let bakiDpk = 0;
  let bakiKl = 0;
  let bakiDiragukan = 0;
  let bakiMacet = 0;
  let countL3 = 0;
  let countH0 = 0;
  let countH3 = 0;
  let downgradeCount = 0;

  const jatuhTempoList: (DebiturRecord & { diffDays: number })[] = [];
  const wilayahMap = new Map<string, { debitur: number; baki: number; bakiNpl: number }>();

  for (const d of prismaStore.collectionItems) {
    if (!cocokCabangAktif(d.cabang, fCabang)) continue;
    totDebitur++;
    totBaki += d.baki;
    if (d.kategori === "LANCAR") bakiLancar += d.baki;
    else if (d.kategori === "DPK") bakiDpk += d.baki;
    else if (d.kategori === "KL") bakiKl += d.baki;
    else if (d.kategori === "DIRAGUKAN") bakiDiragukan += d.baki;
    else bakiMacet += d.baki;

    if (d.kolKkr.toUpperCase() === "L3") countL3++;
    const sNow = skorKol[d.kol] || skorKol[d.kolKkr] || 1;
    const sOld = skorKol[d.kolSblm] || 1;
    if (sNow > sOld) downgradeCount++;

    if (d.jtTime !== null) {
      const diffDays = Math.round((d.jtTime - todayTime) / 86_400_000);
      if (diffDays === 0) {
        countH0++;
        jatuhTempoList.push({ ...d, diffDays });
      } else if (diffDays > 0 && diffDays <= 3) {
        countH3++;
        jatuhTempoList.push({ ...d, diffDays });
      }
    }

    const kec = d.kecamatan || "Lainnya";
    const curW = wilayahMap.get(kec) || { debitur: 0, baki: 0, bakiNpl: 0 };
    curW.debitur++;
    curW.baki += d.baki;
    if (d.kategori === "KL" || d.kategori === "DIRAGUKAN" || d.kategori === "MACET") {
      curW.bakiNpl += d.baki;
    }
    wilayahMap.set(kec, curW);
  }

  const exec = prismaStore.execDash as Record<string, Record<string, Record<string, number>>> | null;
  const kydExec = exec?.kyd?.[fCabang] || exec?.kyd?.ALL || null;
  const debExec = exec?.debitur?.[fCabang] || exec?.debitur?.ALL || null;
  const realExec = exec?.realisasi?.[fCabang] || exec?.realisasi?.ALL || null;
  const kolExec = exec?.kolektibilitas?.[fCabang] || exec?.kolektibilitas?.ALL || null;
  const kualExec = exec?.kualitas?.[fCabang] || exec?.kualitas?.ALL || null;

  const bakiAktif = kydExec && Number(kydExec.realTime) > 0 ? Number(kydExec.realTime) : totBaki;
  const bakiBlnLalu = kydExec && Number(kydExec.bulanLalu) > 0 ? Number(kydExec.bulanLalu) : bakiAktif;
  const bakiThnLalu =
    kydExec && Number(kydExec.tahunLaluColF || kydExec.tahunLalu) > 0
      ? Number(kydExec.tahunLaluColF || kydExec.tahunLalu)
      : bakiAktif;
  const targetKyd = kydExec && Number(kydExec.target) > 0 ? Number(kydExec.target) : 0;

  const debAktif = debExec && Number(debExec.realTime) > 0 ? Math.round(Number(debExec.realTime)) : totDebitur;
  const debBlnLalu = debExec && Number(debExec.bulanLalu) > 0 ? Math.round(Number(debExec.bulanLalu)) : debAktif;
  const debThnLalu = debExec && Number(debExec.tahunLalu) > 0 ? Math.round(Number(debExec.tahunLalu)) : debAktif;
  const targetDeb = debExec && Number(debExec.target) > 10 ? Math.round(Number(debExec.target)) : Math.round(debThnLalu * 1.1);

  const realBruto = realExec ? Number(realExec.bruto || realExec.realisasi || 0) : 0;
  const realNetto = realExec ? Number(realExec.netto || 0) : bakiAktif - bakiBlnLalu;

  const bakiNpl = bakiKl + bakiDiragukan + bakiMacet;
  const pct = (part: number) => (totBaki > 0 ? (part / totBaki) * 100 : 0);

  const pLancar = totBaki > 0 ? pct(bakiLancar) : Number(kolExec?.lancar || 0);
  const pDpk = totBaki > 0 ? pct(bakiDpk) : Number(kolExec?.dpk || 0);
  const pKl = pct(bakiKl);
  const pDiragukan = pct(bakiDiragukan);
  const pMacet = pct(bakiMacet);
  const pNpl = totBaki > 0 ? pct(bakiNpl) : Number(kolExec?.npl || 0);

  const rrVal = kualExec && Number(kualExec.rr) > 0 ? Number(kualExec.rr) : pLancar;
  const larVal = kualExec && Number(kualExec.lar) > 0 ? Number(kualExec.lar) : pDpk + pNpl;

  const heroMetrics: HeroMetric[] = [
    {
      id: "baki-debet",
      label: "Total Baki Debet",
      nilaiUtama: formatRpBulat(bakiAktif),
      vsBlnLalu: formatTrend(bakiAktif, bakiBlnLalu, true),
      vsThnLalu: formatTrend(bakiAktif, bakiThnLalu, true),
      realisasiBruto: formatRpBulat(realBruto),
      realisasiNetto: formatRpBulat(realNetto),
      targetLabel: targetKyd > 0 ? `Target RBB: ${formatRpRingkas(targetKyd)}` : "Target RBB",
      targetPct: targetKyd > 0 ? (bakiAktif / targetKyd) * 100 : 0
    },
    {
      id: "total-debitur",
      label: "Total Debitur Aktif (NOA)",
      nilaiUtama: `${debAktif.toLocaleString("id-ID")} Rek`,
      vsBlnLalu: formatTrend(debAktif, debBlnLalu, false),
      vsThnLalu: formatTrend(debAktif, debThnLalu, false),
      realisasiBruto: `H-0: ${countH0} Rek`,
      realisasiNetto: `H+1..3: ${countH3} Rek`,
      targetLabel: targetDeb > 0 ? `Target RBB: ${targetDeb.toLocaleString("id-ID")} Rek` : "Target Debitur",
      targetPct: targetDeb > 0 ? (debAktif / targetDeb) * 100 : 0
    },
    {
      id: "kualitas-kredit",
      label: "Rasio Kesehatan Portofolio",
      nilaiUtama: `RR ${rrVal.toFixed(2).replace(".", ",")}%`,
      vsBlnLalu: `LAR ${larVal.toFixed(2).replace(".", ",")}%`,
      vsThnLalu: `NPL ${pNpl.toFixed(2).replace(".", ",")}%`,
      realisasiBruto: `Rek L3: ${countL3} Rek`,
      realisasiNetto: `Downgrade: ${downgradeCount} Rek`,
      targetLabel: "Batas NPL Sehat: ≤ 5,0%",
      targetPct: Math.min(100, (pNpl / 5) * 100)
    }
  ];

  const kolRows: KolektibilitasRow[] = [
    { kode: "1", label: "Lancar", nominal: formatRpRingkas(bakiLancar), persen: pLancar, delta: `${totBaki > 0 ? "Live" : "—"}`, warnaDot: "#4ade80", arahDelta: "down" },
    { kode: "2", label: "Dalam Perhatian Khusus", nominal: formatRpRingkas(bakiDpk), persen: pDpk, delta: `${totBaki > 0 ? "Live" : "—"}`, warnaDot: "#facc15", arahDelta: "flat" },
    { kode: "3", label: "Kurang Lancar", nominal: formatRpRingkas(bakiKl), persen: pKl, delta: `${totBaki > 0 ? "Live" : "—"}`, warnaDot: "#fb923c", arahDelta: pKl > 0 ? "up" : "flat" },
    { kode: "4", label: "Diragukan", nominal: formatRpRingkas(bakiDiragukan), persen: pDiragukan, delta: `${totBaki > 0 ? "Live" : "—"}`, warnaDot: "#f87171", arahDelta: pDiragukan > 0 ? "up" : "flat" },
    { kode: "5", label: "Macet", nominal: formatRpRingkas(bakiMacet), persen: pMacet, delta: `${totBaki > 0 ? "Live" : "—"}`, warnaDot: "#ef4444", arahDelta: pMacet > 0 ? "up" : "flat" }
  ];

  const wilayahStats = Array.from(wilayahMap.entries())
    .map(([kecamatan, s]) => ({
      kecamatan,
      debitur: s.debitur,
      baki: s.baki,
      nplPct: s.baki > 0 ? (s.bakiNpl / s.baki) * 100 : 0
    }))
    .sort((a, b) => b.baki - a.baki)
    .slice(0, 12);

  jatuhTempoList.sort((a, b) => a.diffDays - b.diffDays || b.baki - a.baki);

  return {
    isLive: true,
    heroMetrics,
    nplGross: pNpl,
    rrVal,
    larVal,
    rbbNplTarget: 5.0,
    countH0,
    countH3,
    downgradeCount,
    kolRows,
    jatuhTempoList,
    wilayahStats
  };
});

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
  prismaStore.availableCabang = ["ALL", "Gondang"];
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
    if (prismaStore.collectionItems.length === 0) {
      const coll = await rpcGetCollectionData(prismaStore.session.token);
      if (Array.isArray(coll) && coll.length > 1) {
        setCollectionRaw(coll);
      }
    }
    if (forceRefresh) {
      const exec = await rpcGetExecutiveDashboard(true, prismaStore.session.token);
      if (exec) {
        prismaStore.execDash = exec;
        refreshCabangList();
      }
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
  prismaStore.collectionItems = [];
  prismaStore.pipelineItems = [];
  prismaStore.janjiItems = [];
  prismaStore.logTagihMap = {};
}
