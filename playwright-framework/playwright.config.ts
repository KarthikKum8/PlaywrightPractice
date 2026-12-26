import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const DEMO_APP_URL = 'http://127.0.0.1:4173';
const baseURL = process.env.BASE_URL || DEMO_APP_URL;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A test that fails and then passes on retry is reported as flaky. Retries run after
  // all other tests, in one worker, so that a busy machine is less likely to be the cause.
  retries: 1,
  retryStrategy: 'isolated',
  failOnFlakyTests: !!process.env.CI,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list'], ['html', { open: 'never' }], ['./src/reporters/healingReporter.ts']],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },
  projects: [
    // Uses the Chrome installed on this PC, because Playwright's own Chromium download
    // fails to start here with "spawn UNKNOWN". Set BROWSER_CHANNEL=msedge in .env for Edge.
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.BROWSER_CHANNEL || 'chrome' } },
    // Deliberately unreliable test for trying the flaky check. Runs only when asked for by name.
    {
      name: 'flaky-demo',
      testDir: './flaky-demo',
      default: false,
      // Only this project retries up to 10 times; every other project keeps the global value above.
      retries: 10,
      use: { ...devices['Desktop Chrome'], channel: process.env.BROWSER_CHANNEL || 'chrome' },
    },
    // Run `npx playwright install firefox webkit` first, then enable these.
    // { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    // { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // Starts the bundled demo app only. Set BASE_URL in .env to test your own site.
  webServer:
    baseURL === DEMO_APP_URL
      ? {
          command: 'node demo-app/server.js',
          url: DEMO_APP_URL,
          reuseExistingServer: !process.env.CI,
        }
      : undefined,
});
