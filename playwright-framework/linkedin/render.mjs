// Renders the LinkedIn images: node linkedin/render.mjs
import { chromium } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
for (const name of ['self-healing', 'flaky-retries']) {
  await page.goto(pathToFileURL(path.join(dir, `${name}.html`)).href);
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
  console.log(`wrote linkedin/${name}.png`);
}
await browser.close();
