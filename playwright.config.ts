import { defineConfig } from "@playwright/test";

/** On a Mac the graphics card draws the picture. Elsewhere, or with SOFTWARE_GL=1, the processor does it, as on GitHub. */
const gpu = process.platform === "darwin" && !process.env.SOFTWARE_GL;
/** Browser tests run against the production build. A new page appears after about six frames; without a graphics card one frame can take a second. */
export default defineConfig({
  testDir: "e2e",
  timeout: gpu ? 90_000 : 240_000,
  expect: { timeout: gpu ? 5_000 : 30_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4174",
    viewport: { width: 1280, height: 800 },
    trace: "off",
    launchOptions: { args: gpu ? ["--use-gl=angle", "--use-angle=metal", "--ignore-gpu-blocklist"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
  webServer: { command: "npx vite preview --port 4174 --strictPort", url: "http://localhost:4174", reuseExistingServer: true },
});
