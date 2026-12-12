# PRISMA PoC — Vue 3 + TypeScript + Vite (Cloudflare Workers)

Prototipe ini menunjukkan struktur PRISMA modern dengan **0 `!important`**, CSS otomatis terisolasi per komponen (`<style scoped>`), pengecekan tipe data TypeScript ketat, dan tetap terhubung ke `Code.gs` via `worker.js` tanpa mengubah backend.

## Cara Deploy Otomatis di Cloudflare Workers (Cukup Setup 1 Kali)

1. **Buat repository atau branch uji coba baru di GitHub** (misalnya `prisma-vue-staging`), lalu unggah seluruh isi folder ini.
2. **Hubungkan ke Cloudflare Workers**:
   - Buka **Cloudflare Dashboard → Workers & Pages → Create → Import a repository**.
   - Pilih repo/branch staging tadi.
   - Isi pengaturan build:
     - **Build command**: `npm run build`
     - **Deploy command**: `npx wrangler deploy`
   - Tambahkan Environment Variable `GAS_API_URL` (URL Web App `/exec` dari `Code.gs` kamu).
3. **Selesai!** Setiap kali kamu push/upload perubahan ke GitHub, Cloudflare otomatis menjalankan `npm run build` (mengecek tipe TypeScript + membangun folder `dist/` dengan hash cache-bust otomatis) dan langsung menayangkannya ke alamat staging — tanpa mengganggu `prisma.kakvicci.workers.dev`.

## Jalankan di Laptop (Opsional)
```bash
npm install
npm run dev
```
 