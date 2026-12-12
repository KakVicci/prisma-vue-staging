export type KolektibilitasKode = "1" | "2" | "3" | "4" | "5";

export type PrismaModuleId =
  | "dashboard"
  | "collection"
  | "potensi"
  | "estimasi-npl"
  | "pipeline"
  | "simulasi"
  | "restrukturisasi"
  | "rute"
  | "ai"
  | "administrasi"
  | "settings";

export interface PrismaNavItem {
  id: PrismaModuleId;
  label: string;
  group: "Utama" | "Kredit & Collection" | "Operasional";
  fase: 1 | 2 | 3 | 4 | 5;
  icon: string;
}

export interface UserSession {
  nip: string;
  nama: string;
  jabatan: string;
  role: string;
  cabangAkses: string;
  tipeUser: "pro" | "basic";
  token: string;
  isDemo?: boolean;
}

export interface LoginRpcResponse {
  status?: boolean;
  pesan?: string;
  namaAO?: string;
  nama?: string;
  nip?: string;
  jabatan?: string;
  roleLevel?: string;
  role?: string;
  kodeCabang?: string;
  cabang?: string;
  token?: string;
  tipeUser?: string;
  kuotaAI?: unknown;
  bootstrapData?: BootstrapRpcResponse;
}

export interface BootstrapRpcResponse {
  status?: boolean;
  execDash?: Record<string, unknown>;
  pipeline?: unknown[];
  janji?: unknown[];
  logTagihMap?: Record<string, unknown>;
  collectionData?: unknown[][];
}

export interface HeroMetric {
  id: string;
  label: string;
  nilaiUtama: string;
  vsBlnLalu: string;
  vsThnLalu: string;
  realisasiBruto: string;
  realisasiNetto: string;
  targetLabel: string;
  targetPct: number;
}

export interface KolektibilitasRow {
  kode: KolektibilitasKode;
  label: string;
  nominal: string;
  persen: number;
  delta: string;
  warnaDot: string;
  arahDelta: "up" | "down" | "flat";
}

export interface DebiturPokokInput {
  norek: string;
  plafond: number;
  baki: number;
  tPokok: number;
  tglRealisasi: string;
  jangkaBulan: number;
  isRestruk?: boolean;
}

export interface EvaluasiPokokResult {
  terbayar: boolean;
  lapis: 0 | 1 | 2;
  alasan: string;
}

/**
 * Logika evaluasi jatuh tempo pokok PRISMA (Lapis 1 + Lapis 2) dalam TypeScript murni.
 */
export function evaluasiJatuhTempoPokok(
  d: DebiturPokokInput,
  hariIni: Date = new Date()
): EvaluasiPokokResult {
  const realDate = new Date(d.tglRealisasi);
  if (Number.isNaN(realDate.getTime()) || d.jangkaBulan <= 0) {
    return { terbayar: false, lapis: 0, alasan: "Data jadwal tidak lengkap" };
  }

  const sudahLewatSiklus = hariIni.getDate() >= realDate.getDate();

  if (sudahLewatSiklus && d.tPokok <= 0) {
    return { terbayar: true, lapis: 1, alasan: "Lapis 1: Lewat tanggal jatuh tempo & tPokok = 0" };
  }

  if (!d.isRestruk && d.plafond > 0 && d.tPokok <= 0) {
    const bulanBerjalan =
      (hariIni.getFullYear() - realDate.getFullYear()) * 12 +
      (hariIni.getMonth() - realDate.getMonth()) +
      1;
    const expectedBaki = Math.max(
      0,
      d.plafond - (d.plafond / d.jangkaBulan) * Math.min(bulanBerjalan, d.jangkaBulan)
    );
    const toleransi = Math.max(50_000, d.plafond * 0.005);
    if (d.baki <= expectedBaki + toleransi) {
      return { terbayar: true, lapis: 2, alasan: "Lapis 2: Baki sesuai jadwal bayar pokok lebih awal" };
    }
  }

  return { terbayar: false, lapis: 0, alasan: "Belum jatuh tempo / masih ada tunggakan pokok" };
}
