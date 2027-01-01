import { defineConfig, devices } from '@playwright/test'

/** The other tests follow the phone's screens. */
const DESKTOP = ['accessibility.spec.ts', 'desktop.spec.ts', 'metronome.spec.ts', 'progress.spec.ts']

export default defineConfig({
  testDir: 'tests/browser',
  timeout: 30_000,
  fullyParallel: true,
  workers: 4,
  use: { baseURL: 'http://localhost:5199' },
  webServer: [
    { command: 'npx vite --port 5199 --strictPort', port: 5199 },
    // The offline test needs the real build: the dev server has no service worker.
    { command: 'npx vite build && npx vite preview --port 5198 --strictPort', port: 5198 },
  ],
  projects: [
    { name: 'chromium', testIgnore: 'desktop.spec.ts', use: { ...devices['Desktop Chrome'], viewport: { width: 393, height: 852 }, launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } } },
    { name: 'webkit', testIgnore: 'desktop.spec.ts', use: { ...devices['iPhone 15'] } },
    { name: 'desktop-chromium', testMatch: DESKTOP, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } } },
    { name: 'desktop-webkit', testMatch: DESKTOP, use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
  ],
})
