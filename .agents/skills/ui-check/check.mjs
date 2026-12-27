import { log } from 'node:console';
import { auditScreen } from './audit.mjs';

import { chromium } from '@playwright/test';
import { mkdir, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';

const output = resolve(argv[2] ?? 'test-results/ui-check');
const mockups = resolve('docs/design');
await mkdir(output, { recursive: true });
const screens = (await readdir(mockups)).filter(file => file.endsWith('.html')).sort();
if (!screens.length) throw new Error('No HTML mockups in docs/design.');
const browser = await chromium.launch();

try {
  for (const [width, height] of [[360, 640], [1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' });
    await page.route('**/*', route => route.request().url().startsWith('file:') ? route.continue() : route.abort());
    for (const screen of screens) {
      await page.goto(pathToFileURL(resolve(mockups, screen)).href);
      const { scroll, findings } = await page.evaluate(auditScreen);
      await page.screenshot({ path: resolve(output, `${width}-${screen.replace('.html', '.png')}`) });
      log(`${width}×${height} ${screen}, ${scroll}px extra scroll: ${findings.join(' | ') || 'no automated findings'}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
