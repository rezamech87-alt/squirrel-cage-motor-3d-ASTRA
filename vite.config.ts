import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

// Relative base: the same build works on GitHub Pages project sites and from any sub-folder.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwind()],
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ["three"],
          r3f: ["@react-three/fiber", "@react-three/drei"],
          charts: ["recharts"],
        },
      },
    },
  },
  test: { include: ["tests/**/*.test.ts"] },
});
