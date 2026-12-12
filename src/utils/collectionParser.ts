export type KolektibilitasKategori = "LANCAR" | "DPK" | "KL" | "DIRAGUKAN" | "MACET";

export interface DebiturRecord {
  cabang: string;
  norek: string;
  nama: string;
  alamat: string;
  kelurahan: string;
  kecamatan: string;
  tglMulai: string;
  tglSampai: string;
  tglJt: string;
  jtTime: number | null;
  hp: string;
  baki: number;
  plafond: number;
  tPokok: number;
  tBunga: number;
  kol: string;
  kolKkr: string;
  kolSblm: string;
  kategori: KolektibilitasKategori;
}

export function parseAngkaId(val: unknown): number {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  const s = String(val ?? "").trim();
  if (!s) return 0;
  // Format Indonesia: 1.250.000,50 atau 1.250.000
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    return parseFloat(s.replace(/\./g, "").replace(",", ".")) || 0;
  }
  const clean = s.replace(/[^0-9,.-]/g, "");
  if (clean.includes(",") && !clean.includes(".")) {
    return parseFloat(clean.replace(",", ".")) || 0;
  }
  return parseFloat(clean.replace(/,/g, "")) || 0;
}

export function parseDateCustom(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) return val;
  const s = String(val).trim();
  if (!s) return null;

  // dd/mm/yyyy atau dd-mm-yyyy
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (dmy) {
    const day = parseInt(dmy[1], 10);
    const mon = parseInt(dmy[2], 10) - 1;
    let yr = parseInt(dmy[3], 10);
    if (yr < 100) yr += 2000;
    const d = new Date(yr, mon, day);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const iso = new Date(s);
  return Number.isNaN(iso.getTime()) ? null : iso;
}

export function getKategoriKol(kolRaw: string, kolKkrRaw = ""): KolektibilitasKategori {
  const k = String(kolRaw || "").toUpperCase().trim();
  const kk = String(kolKkrRaw || "").toUpperCase().trim();
  if (k === "1" || k.includes("LANCAR") && !k.includes("KURANG") || kk === "L0" || kk === "L1") {
    return "LANCAR";
  }
  if (k === "2" || k.includes("DPK") || k.includes("PERHATIAN") || kk === "L2" || kk === "L3") {
    return "DPK";
  }
  if (k === "3" || k.includes("KURANG")) return "KL";
  if (k === "4" || k.includes("DIRAGUKAN")) return "DIRAGUKAN";
  if (k === "5" || k.includes("MACET")) return "MACET";
  return "LANCAR";
}

export function formatRpBulat(n: number): string {
  const rounded = Math.round(Number(n) || 0);
  const sign = rounded < 0 ? "-" : "";
  return `${sign}Rp ${Math.abs(rounded).toLocaleString("id-ID")}`;
}

export function formatRpRingkas(n: number): string {
  const num = Number(n) || 0;
  const sign = num < 0 ? "-" : "";
  const abs = Math.abs(num);
  if (abs >= 1e9) return `${sign}Rp ${(abs / 1e9).toFixed(2).replace(".", ",")} M`;
  if (abs >= 1e6) return `${sign}Rp ${(abs / 1e6).toFixed(1).replace(".", ",")} Jt`;
  return `${sign}Rp ${Math.round(abs).toLocaleString("id-ID")}`;
}

export function cocokCabangAktif(cabangRow: string, filterCabang: string): boolean {
  const f = String(filterCabang || "ALL").trim().toUpperCase();
  if (!f || f === "ALL" || f === "SEMUA" || f === "SEMUA CABANG") return true;
  const r = String(cabangRow || "").trim().toUpperCase();
  if (!r) return false;
  return r === f || r.includes(f) || f.includes(r);
}

/**
 * Parser 2D array collectionData (sheet NS) — menggunakan deteksi header persis script1.js.
 */
export function parseCollectionRows(rawArray: unknown[][]): {
  items: DebiturRecord[];
  cabangList: string[];
} {
  if (!Array.isArray(rawArray) || rawArray.length <= 1) {
    return { items: [], cabangList: [] };
  }

  let hdrRowIdx = 0;
  for (let r = 0; r < Math.min(3, rawArray.length); r++) {
    const rUpper = (rawArray[r] || []).map((x) => String(x ?? "").toUpperCase().trim());
    if (rUpper.some((h) => h === "NOREK" || h === "DEBITUR" || h.includes("BAKI") || h === "PLAFOND")) {
      hdrRowIdx = r;
      break;
    }
  }

  const rows = hdrRowIdx > 0 ? rawArray.slice(hdrRowIdx) : rawArray;
  const headers = (rows[0] || []).map((h) => String(h ?? "").toUpperCase().trim());

  const idx = (pred: (h: string) => boolean) => headers.findIndex(pred);
  const cKantor = idx((h) => h === "KANTOR");
  const cKk = idx((h) => h === "KK");
  const cNorek = idx((h) => h.includes("NOREK") || h.includes("REKENING"));
  const cDebitur = idx((h) => h.includes("DEBITUR") || h === "NAMA");
  const cAlamat = idx((h) => h.includes("ALAMAT"));
  const cKelurahan = idx((h) => h.includes("KELURAHAN"));
  const cKecamatan = idx((h) => h.includes("KECAMATAN"));
  const cMulai = idx((h) => h === "MULAI" || h === "DARI" || h.includes("TGL CAIR") || h.includes("REALISASI"));
  const cSampai = idx((h) => h === "SAMPAI" || h === "AKHIR" || h.includes("JT AKHIR"));
  let cTglJt = idx((h) => h === "REAL TIME" || h.includes("JATUH TEMPO") || h.includes("TGL JT"));
  if (cTglJt === -1) cTglJt = cSampai;
  const cHp = idx((h) => h === "HP" || h.includes("WA") || h.includes("TELEPON"));
  const cBaki = idx((h) => h.includes("BAKI DEBET") || h.includes("BAKI_DEBET") || h === "BAKI");
  const cPlafond = idx((h) => h.includes("PLAFOND"));
  let cKol = idx((h) => h === "KOLEK" || h === "KOLEKTIBILITAS");
  if (cKol === -1) cKol = idx((h) => h.includes("KOL"));
  const cKolKkr = idx((h) => h.includes("KOL KKR"));
  const cKolSblm = idx((h) => h.includes("KOL SBLMNYA"));
  const cTPokok = idx((h) => h.includes("T_POKOK") || h.includes("TUNGGAKAN POKOK") || h === "T.POKOK");
  const cTBunga = idx((h) => h.includes("T_BUNGA") || h.includes("TUNGGAKAN BUNGA") || h === "T.BUNGA");

  const getStr = (row: unknown[], col: number) => (col >= 0 ? String(row[col] ?? "").trim() : "");
  const getNum = (row: unknown[], col: number) => (col >= 0 ? parseAngkaId(row[col]) : 0);

  const items: DebiturRecord[] = [];
  const cabangSet = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row) || row.length === 0) continue;
    const nama = getStr(row, cDebitur);
    const norek = getStr(row, cNorek);
    if (!nama && !norek) continue;

    const cabang = getStr(row, cKk) || getStr(row, cKantor) || "016";
    if (cabang) cabangSet.add(cabang);

    const kol = getStr(row, cKol);
    const kolKkr = getStr(row, cKolKkr);
    const tglJt = getStr(row, cTglJt);
    const jtDate = parseDateCustom(tglJt);
    if (jtDate) jtDate.setHours(0, 0, 0, 0);

    items.push({
      cabang,
      norek,
      nama,
      alamat: getStr(row, cAlamat),
      kelurahan: getStr(row, cKelurahan),
      kecamatan: getStr(row, cKecamatan) || "Lainnya",
      tglMulai: getStr(row, cMulai),
      tglSampai: getStr(row, cSampai),
      tglJt,
      jtTime: jtDate ? jtDate.getTime() : null,
      hp: getStr(row, cHp),
      baki: getNum(row, cBaki),
      plafond: getNum(row, cPlafond),
      tPokok: getNum(row, cTPokok),
      tBunga: getNum(row, cTBunga),
      kol,
      kolKkr,
      kolSblm: getStr(row, cKolSblm),
      kategori: getKategoriKol(kol, kolKkr)
    });
  }

  return {
    items,
    cabangList: Array.from(cabangSet).sort((a, b) => a.localeCompare(b, "id"))
  };
}
