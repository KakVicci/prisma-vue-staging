/* V231 PRISMA Cloudflare Worker — Same-Origin /api Proxy, Security Headers, SPA Fallback & Edge HMAC Session (@ponytail) */
const SESSION_COOKIE = "prisma_sess";
const SESSION_TTL_SEC = 43200; // 12 jam

function withSecurityHeaders(res, extraHeaders) {
  const headers = new Headers(res.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "geolocation=(self), camera=(self), microphone=()");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) headers.append(k, v);
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function b64urlEncode(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecodeToStr(str) {
  const pad = str.length % 4 ? "=".repeat(4 - (str.length % 4)) : "";
  const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function getHmacKey(env) {
  const rawSecret = String(env.SESSION_SECRET || env.GAS_API_URL || "prisma-fallback-secret").trim();
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(rawSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function signSessionToken(payloadObj, env) {
  const key = await getHmacKey(env);
  const payloadB64 = b64urlEncode(new TextEncoder().encode(JSON.stringify(payloadObj)));
  const sigBuf = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  return payloadB64 + "." + b64urlEncode(new Uint8Array(sigBuf));
}

async function verifySessionToken(tokenStr, env) {
  if (!tokenStr || tokenStr.indexOf(".") === -1) return { state: "invalid" };
  const parts = tokenStr.split(".");
  if (parts.length !== 2) return { state: "invalid" };
  try {
    const key = await getHmacKey(env);
    const sigPad = parts[1].length % 4 ? "=".repeat(4 - (parts[1].length % 4)) : "";
    const sigBin = atob(parts[1].replace(/-/g, "+").replace(/_/g, "/") + sigPad);
    const sigBytes = new Uint8Array(sigBin.length);
    for (let i = 0; i < sigBin.length; i++) sigBytes[i] = sigBin.charCodeAt(i);
    const ok = await crypto.subtle.verify("HMAC", key, sigBytes, new TextEncoder().encode(parts[0]));
    if (!ok) return { state: "invalid" };
    const payload = JSON.parse(b64urlDecodeToStr(parts[0]));
    if (!payload || !payload.exp || Date.now() > payload.exp) return { state: "expired" };
    return { state: "valid", payload };
  } catch (_) {
    return { state: "invalid" };
  }
}

function readCookie(request, name) {
  const raw = request.headers.get("Cookie") || "";
  const parts = raw.split(";");
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i].trim();
    if (p.startsWith(name + "=")) return p.slice(name.length + 1);
  }
  return "";
}

function buildSessionCookie(tokenVal, isSecure, maxAge) {
  return `${SESSION_COOKIE}=${tokenVal}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${isSecure ? "; Secure" : ""}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isSecure = url.protocol === "https:";

    if (url.pathname === "/api/logout") {
      if (request.method !== "POST") {
        return withSecurityHeaders(Response.json({ ok: false, error: "Method harus POST" }, { status: 405 }));
      }
      return withSecurityHeaders(
        Response.json({ ok: true }),
        { "Set-Cookie": buildSessionCookie("", isSecure, 0), "Cache-Control": "no-store" }
      );
    }

    if (url.pathname === "/api") {
      if (request.method === "OPTIONS") {
        return withSecurityHeaders(new Response(null, { status: 204 }));
      }
      if (request.method !== "POST") {
        return withSecurityHeaders(Response.json({ ok: false, error: "Method harus POST" }, { status: 405 }));
      }
      const origin = request.headers.get("Origin");
      const fetchSite = request.headers.get("Sec-Fetch-Site");
      if ((origin && origin !== url.origin) || fetchSite === "cross-site") {
        return withSecurityHeaders(Response.json({ ok: false, error: "Akses lintas-origin ditolak." }, { status: 403 }));
      }
      const gasUrl = String(env.GAS_API_URL || "").trim();
      if (!gasUrl || gasUrl.indexOf("PASTE_URL_") === 0) {
        return withSecurityHeaders(Response.json({ ok: false, error: "Variable GAS_API_URL belum diisi di Cloudflare Worker Settings / wrangler.jsonc" }, { status: 500 }));
      }

      const bodyText = await request.text();
      let reqJson = null;
      try { reqJson = JSON.parse(bodyText); } catch (_) {}
      const fnName = reqJson && typeof reqJson.fn === "string" ? reqJson.fn.trim() : "";
      const hasLegacyToken = !!(reqJson && typeof reqJson.token === "string" && reqJson.token.trim());

      // Edge Auth Guard untuk semua fungsi selain verifikasiLogin
      if (fnName !== "verifikasiLogin") {
        const cookieVal = readCookie(request, SESSION_COOKIE);
        if (cookieVal) {
          const v = await verifySessionToken(cookieVal, env);
          if (v.state !== "valid") {
            return withSecurityHeaders(
              Response.json({ ok: false, error: "Sesi Anda telah berakhir. Silakan login kembali." }, { status: 401 }),
              { "Set-Cookie": buildSessionCookie("", isSecure, 0), "Cache-Control": "no-store" }
            );
          }
        } else if (!hasLegacyToken) {
          return withSecurityHeaders(
            Response.json({ ok: false, error: "Akses ditolak. Silakan login terlebih dahulu." }, { status: 401 }),
            { "Cache-Control": "no-store" }
          );
        }
      }

      try {
        const res = await fetch(gasUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          redirect: "follow",
          body: bodyText
        });
        const text = await res.text();
        if (text.trim().startsWith("<")) {
          return withSecurityHeaders(Response.json({
            ok: false,
            error: "GAS mengembalikan HTML (bukan JSON). Pastikan Code.txt sudah berisi doPost, Deploy baru (/exec), dan Who has access = Anyone."
          }, { status: 502 }));
        }

        const extra = { "Cache-Control": "no-store" };
        if (fnName === "verifikasiLogin" && res.status === 200) {
          try {
            const parsed = JSON.parse(text);
            if (parsed && parsed.ok && parsed.data && parsed.data.status === true) {
              const sessToken = await signSessionToken({
                u: String(parsed.data.username || parsed.data.nip || (reqJson && reqJson.args && reqJson.args[0]) || "").trim(),
                role: String(parsed.data.role || parsed.data.roleLevel || "").trim(),
                exp: Date.now() + SESSION_TTL_SEC * 1000
              }, env);
              extra["Set-Cookie"] = buildSessionCookie(sessToken, isSecure, SESSION_TTL_SEC);
            }
          } catch (_) {}
        }

        return withSecurityHeaders(new Response(text, {
          status: res.status,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        }), extra);
      } catch (err) {
        return withSecurityHeaders(Response.json({ ok: false, error: "Proxy gagal menghubungi GAS: " + (err && err.message ? err.message : String(err)) }, { status: 502 }));
      }
    }

    const assetRes = await env.ASSETS.fetch(request);
    if (
      assetRes.status === 404 &&
      request.method === "GET" &&
      !url.pathname.startsWith("/assets/") &&
      !url.pathname.startsWith("/api") &&
      !/\.[a-zA-Z0-9]+$/.test(url.pathname)
    ) {
      const spaReq = new Request(new URL("/index.html", url.origin), { method: "GET", headers: request.headers });
      const spaRes = await env.ASSETS.fetch(spaReq);
      return withSecurityHeaders(spaRes);
    }
    return withSecurityHeaders(assetRes);
  }
};
