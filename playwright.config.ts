import { defineConfig } from "@playwright/test";

/** Browser tests run against the production build. */
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4174",
    viewport: { width: 1280, height: 800 },
    trace: "off",
    // On a Mac the graphics card is used, elsewhere the software renderer.
    launchOptions: { args: process.platform === "darwin" ? ["--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
  webServer: { command: "npx vite preview --port 4174 --strictPort", url: "http://localhost:4174", reuseExistingServer: true },
});
