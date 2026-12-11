import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: "dist",
    sourcemap: false
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "https://prisma.kakvicci.workers.dev",
        changeOrigin: true
      }
    }
  }
});
