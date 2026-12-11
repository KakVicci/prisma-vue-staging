import type { UserSession } from "../types/prisma";

interface GasApiResponse<T> {
  status?: string;
  success?: boolean;
  message?: string;
  data?: T;
}

/**
 * Klien /api yang langsung kompatibel dengan worker.js + Code.gs PRISMA saat ini.
 */
export async function callPrismaApi<T>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<GasApiResponse<T>> {
  const res = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload })
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat memanggil ${action}`);
  }
  return (await res.json()) as GasApiResponse<T>;
}

export async function loginPrisma(
  username: string,
  password: string
): Promise<UserSession> {
  const res = await callPrismaApi<UserSession>("login", { username, password });
  if (res.data) return res.data;
  throw new Error(res.message || "Login gagal");
}
