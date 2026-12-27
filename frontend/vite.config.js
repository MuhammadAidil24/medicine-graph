import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 5173,
    // Permintaan ke /api diteruskan ke backend, jadi di kode cukup tulis /api/...
    proxy: { "/api": "http://localhost:3000" },
  },
});
