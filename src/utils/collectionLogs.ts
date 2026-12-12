import { evaluasiJatuhTempoPokok, type EvaluasiPokokResult } from "../types/prisma";
import { parseDateCustom, type DebiturRecord } from "./collectionParser";

export interface LogTagihEntry {
  id: string;
  waktu: string;
  jenis: string;
  keterangan: string;
  petugas: string;
  geotag?: string;
}

/**
 * Sama persis dengan isLogJenisSurat di mod_janji.js (V259-V260).
 */
export function isLogJenisSurat(jenis: unknown): boolean {
  const j = String(jenis ?? "").toUpperCase().trim();
  return (
    j.includes("SP") ||
    j.includes("SURAT") ||
    j.includes("PANGGILAN") ||
    j.includes("LELANG")
  );
}

function normalizeLogItem(raw: unknown, idx: number): LogTagihEntry {
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>;
    return {
      id: String(r.id || `log_${idx}`),
      waktu: String(r.waktu || r.tanggal || r.tgl || "-"),
      jenis: String(r.jenis || r.tipe || "KUNJUNGAN").toUpperCase().trim(),
      keterangan: String(r.keterangan || r.catatan || "-"),
      petugas: String(r.petugas || r.ao || "-"),
      geotag: r.geotag ? String(r.geotag) : undefined
    };
  }
  return {
    id: `log_${idx}`,
    waktu: "-",
    jenis: "KUNJUNGAN",
    keterangan: String(raw ?? "-"),
    petugas: "-"
  };
}

export function getAllLogsForNorek(
  logTagihMap: Record<string, unknown>,
  norek: string
): LogTagihEntry[] {
  const key = String(norek || "").trim().toUpperCase();
  if (!key || !logTagihMap) return [];
  const raw = logTagihMap[key] ?? logTagihMap[norek];
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeLogItem);
}

/**
 * Riwayat Tindak Lanjut (HANYA kunjungan/WA/telepon/janji — bebas log surat).
 */
export function getRiwayatTindakLanjut(
  logTagihMap: Record<string, unknown>,
  norek: string
): LogTagihEntry[] {
  return getAllLogsForNorek(logTagihMap, norek).filter((item) => !isLogJenisSurat(item.jenis));
}

/**
 * Riwayat Surat (HANYA SP I/II/III, Surat, Panggilan, Lelang).
 */
export function getRiwayatSurat(
  logTagihMap: Record<string, unknown>,
  norek: string
): LogTagihEntry[] {
  return getAllLogsForNorek(logTagihMap, norek).filter((item) => isLogJenisSurat(item.jenis));
}

/**
 * Hitung jangka waktu (bulan) dan evaluasi Lapis 1 + Lapis 2 untuk debitur.
 */
export function evaluasiPokokDebitur(d: DebiturRecord): EvaluasiPokokResult {
  const dMulai = parseDateCustom(d.tglMulai);
  const dSampai = parseDateCustom(d.tglSampai);
  let jangkaBulan = 0;
  if (dMulai && dSampai) {
    jangkaBulan =
      (dSampai.getFullYear() - dMulai.getFullYear()) * 12 +
      (dSampai.getMonth() - dMulai.getMonth());
  }
  const isoMulai = dMulai
    ? `${dMulai.getFullYear()}-${String(dMulai.getMonth() + 1).padStart(2, "0")}-${String(dMulai.getDate()).padStart(2, "0")}`
    : d.tglMulai;

  return evaluasiJatuhTempoPokok({
    norek: d.norek,
    plafond: d.plafond,
    baki: d.baki,
    tPokok: d.tPokok,
    tglRealisasi: isoMulai,
    jangkaBulan: Math.max(1, jangkaBulan || 12),
    isRestruk: d.kolKkr.toUpperCase().includes("RESTRUK")
  });
}

export function formatWaNumber(hp: string): string {
  const digits = String(hp || "").replace(/[^0-9]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("62")) return digits;
  return "62" + digits;
}
