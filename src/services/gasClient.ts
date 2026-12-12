import type { BootstrapRpcResponse, LoginRpcResponse } from "../types/prisma";

interface WorkerEnvelope<T> {
  ok?: boolean;
  data?: T;
  error?: string;
}

function readStoredToken(): string {
  try {
    return String(localStorage.getItem("kredoToken") || "").trim();
  } catch {
    return "";
  }
}

export async function callGas<T>(
  fn: string,
  args: unknown[] = [],
  tokenOverride?: string
): Promise<T> {
  const token = tokenOverride !== undefined ? tokenOverride : readStoredToken();
  const res = await fetch("/api", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    redirect: "follow",
    body: JSON.stringify({ fn, args, token })
  });

  const rawText = await res.text();
  let parsed: WorkerEnvelope<T> | null = null;
  try {
    parsed = JSON.parse(rawText) as WorkerEnvelope<T>;
  } catch {
    // non-JSON handled below
  }

  if (!res.ok) {
    throw new Error(parsed?.error || `HTTP ${res.status} saat memanggil ${fn}`);
  }
  if (!parsed) {
    throw new Error("Respons server bukan JSON. Periksa GAS_API_URL di Cloudflare Workers.");
  }
  if (!parsed.ok) {
    throw new Error(parsed.error || `Gagal memproses ${fn} di server.`);
  }
  return parsed.data as T;
}

export function getCurrentBulanTahun(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}`;
}

export function rpcVerifikasiLogin(nip: string, passcode: string, bulanTahun = getCurrentBulanTahun()) {
  return callGas<LoginRpcResponse>("verifikasiLogin", [nip, passcode, bulanTahun], "");
}

export function rpcGetBootstrap(bulanTahun = getCurrentBulanTahun(), token?: string) {
  return callGas<BootstrapRpcResponse>("getBootstrapDataPrismaV47", [bulanTahun], token);
}

export function rpcGetCollectionData(token?: string) {
  return callGas<unknown[][]>("getCollectionData", [], token);
}

export function rpcGetExecutiveDashboard(forceRefresh = true, token?: string) {
  return callGas<Record<string, unknown>>("getExecutiveDashboardData", [forceRefresh], token);
}

export function rpcCatatLogTagihan(payload: Record<string, unknown>, token?: string) {
  return callGas<{ status?: boolean; pesan?: string }>(
    "catatLogTagihanServer",
    [payload, token || readStoredToken()],
    token
  );
}

export function rpcGetDataPipeline(
  bulanTahun = getCurrentBulanTahun(),
  modePipe: "KREDIT" | "RESTRUKTURISASI" = "KREDIT",
  token?: string
) {
  return callGas<unknown[]>("getDataPipeline", [bulanTahun, modePipe], token);
}

export function rpcUpdateKolomPipeline(
  idKartu: string,
  targetColId: string,
  modePipe: "KREDIT" | "RESTRUKTURISASI" = "KREDIT",
  token?: string
) {
  return callGas<unknown>(
    "updateKolomPipeline",
    [idKartu, targetColId, token || readStoredToken(), modePipe],
    token
  );
}

export function rpcPanggilAI(promptText: string, userMeta: Record<string, unknown>, token?: string) {
  return callGas<unknown>("panggilAI", [promptText, userMeta], token);
}

export function rpcBuatSuratOtomatis(
  debiturObj: Record<string, unknown>,
  jenisSurat: string,
  dataManual: Record<string, unknown>,
  token?: string
) {
  return callGas<unknown>(
    "buatSuratOtomatis",
    [debiturObj, jenisSurat, dataManual, token || readStoredToken()],
    token
  );
}

export function rpcUbahPasscode(nip: string, passLama: string, passBaru: string, token?: string) {
  return callGas<{ status?: boolean; pesan?: string }>(
    "ubahPasscodeUserServer",
    [nip, passLama, passBaru, token || readStoredToken()],
    token
  );
}
