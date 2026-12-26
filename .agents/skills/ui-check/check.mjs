/* global document, getComputedStyle, innerHeight, innerWidth, NodeFilter */
import { log } from 'node:console';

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
      const { scroll, findings } = await page.evaluate(() => {
        const findings = new Set();
        const visible = element => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
        const scroll = document.documentElement.scrollHeight - innerHeight;
        const buffer = innerWidth === 360 && document.body.dataset.layout !== 'step' ? 160 : 0;
        if (document.documentElement.scrollWidth > innerWidth) findings.add('Sideways page scroll');
        if (scroll > buffer) findings.add(`Default vertical scroll: ${scroll}px, budget ${buffer}px`);
        const primary = document.querySelector('[data-primary]');
        const rail = document.querySelector('.rail');
        const fixedRail = rail && getComputedStyle(rail).position === 'fixed';
        const visibleBottom = fixedRail ? rail.getBoundingClientRect().top : innerHeight;
        if (primary?.getBoundingClientRect().bottom > visibleBottom) {
          findings.add('Primary action below the usable first view');
        }
        for (const job of document.querySelectorAll('[data-job]')) {
          const title = job.querySelector('h1, h2, h3');
          if (!title?.textContent.trim() || !visible(title)) findings.add('Missing job title');
          for (const label of ['Agency', 'Who has it now', 'Status']) {
            const term = [...job.querySelectorAll('dt')].find(dt => dt.textContent.trim() === label);
            if (!term || !visible(term) || !term.nextElementSibling?.textContent.trim()) findings.add(`Missing job field: ${label}`);
          }
        }
        for (const pair of document.querySelectorAll('[data-groups]')) {
          const [first, second] = pair.children;
          if (second.getBoundingClientRect().left <= first.getBoundingClientRect().left) findings.add('Groups are stacked');
        }
        const history = document.querySelector('[data-history]');
        if (history && (history.querySelectorAll(':scope > li').length !== 3 ||
          !document.querySelector('details > summary')?.textContent.includes('Show all'))) findings.add('Check history preview');
        for (const control of document.querySelectorAll('a[href], button, input, textarea, select, summary')) {
          if (!visible(control)) continue;
          const rect = control.getBoundingClientRect();
          if (rect.width < 44 || rect.height < 44) findings.add(`Small target: ${control.innerText?.trim() || control.tagName}`);
        }

        // The mockup uses solid CSS surfaces. Images, gradients and native states need visual review.
        const rgb = value => value.match(/[\d.]+/g)?.map(Number);
        const luminance = colour => colour.slice(0, 3).map(channel => {
          const v = channel / 255;
          return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
        }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const label = node.textContent.trim();
          const element = node.parentElement;
          if (!label || element.closest('script, style') || !visible(element)) continue;
          if (element.closest('details:not([open])') && !element.closest('summary')) continue;
          const style = getComputedStyle(element);
          if (parseFloat(style.fontSize) < 14) findings.add(`Small text: ${label}`);
          let background = [255, 255, 255];
          for (let ancestor = element; ancestor; ancestor = ancestor.parentElement) {
            const paint = rgb(getComputedStyle(ancestor).backgroundColor);
            if (paint && (paint[3] ?? 1) === 1) {
              background = paint;
              break;
            }
          }
          const values = [luminance(rgb(style.color)), luminance(background)];
          const ratio = (Math.max(...values) + .05) / (Math.min(...values) + .05);
          if (ratio < 4.5) findings.add(`Low contrast (${ratio.toFixed(2)}:1): ${label}`);
        }
        return { scroll, findings: [...findings] };
      });
      await page.screenshot({ path: resolve(output, `${width}-${screen.replace('.html', '.png')}`) });
      log(`${width}×${height} ${screen}, ${scroll}px extra scroll: ${findings.join(' | ') || 'no automated findings'}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
