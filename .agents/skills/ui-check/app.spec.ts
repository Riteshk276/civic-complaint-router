import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';
import { fakeBackend, shareToken } from '../../../tests/fake-backend';
import { auditScreen } from './audit.mjs';

test('audit the app with fictional reports', async ({ page, baseURL, viewport }) => {
  const { width, height } = viewport!;
  const phone = width === 360;
  const output = resolve(process.env.UI_CHECK_OUTPUT ?? 'test-results/ui-check-app/screenshots');
  await mkdir(output, { recursive: true });
  await page.route('**/*', route => route.request().url().startsWith(baseURL + '/') ? route.continue() : route.abort());
  await fakeBackend(page);

  async function capture(screen: string, { budget = phone ? 160 : 0, primarySelector, keepScroll = false }: {
    budget?: number; primarySelector?: string; keepScroll?: boolean;
  } = {}) {
    if (!keepScroll) await page.evaluate(() => window.scrollTo(0, 0));
    const info = await page.evaluate(auditScreen, { budget, primarySelector });
    await page.screenshot({ path: resolve(output, `${width}-${screen}.png`) });
    console.log(`${width}×${height} ${screen}, ${info.scroll}px extra scroll: ${info.findings.join(' | ') || 'no automated findings'}`);
  }

  async function side(name: 'Citizen' | 'DJB' | 'PWD' | 'Inspector') {
    const switchSide = page.getByRole('link', { name: 'Switch side' });
    if (await switchSide.count()) await switchSide.click();
    else await page.goto('/');
    if (name !== 'Citizen') await page.getByRole('button', { name: 'Agency', exact: true }).click();
    await page.getByRole('button', { name, exact: true }).click();
  }

  await page.goto('/');
  const citizen = page.getByRole('button', { name: 'Citizen', exact: true });
  await expect(citizen).toBeVisible();
  await capture('entry', { budget: 0 });
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  await citizen.click();
  const description = page.getByRole('textbox', { name: 'What is wrong?' });
  await description.fill('सड़क के नीचे पानी का पाइप टूट गया है।');
  await capture('report-hindi', { budget: 0, primarySelector: 'button[type=submit]' });
  await description.fill('Dirty water is coming out of the side drain and the middle cover.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Question 1 of up to 3')).toBeVisible();
  await capture('question', { budget: 0 });
  await page.getByRole('button', { name: 'Both', exact: true }).click();
  await page.getByRole('button', { name: 'There is a PWD board' }).click();
  await expect(page.getByRole('button', { name: 'No, that is not it' })).toBeVisible();
  await capture('understood', { budget: 0 });
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await expect(page.getByRole('button', { name: 'Place the pin myself' })).toBeVisible();
  await capture('location', { budget: 0 });
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  const map = page.getByRole('region', { name: /^Pin map/ });
  await expect(map).toBeVisible();
  await map.focus();
  const before = await page.getByLabel('Longitude').inputValue();
  await page.keyboard.press('ArrowRight');
  expect(await page.getByLabel('Longitude').inputValue()).not.toBe(before);
  await capture('pin', { budget: 0, primarySelector: '.location-pin-confirm' });
  if (phone) {
    const mapBox = (await map.boundingBox())!;
    const confirmBox = (await page.locator('.location-pin-confirm').boundingBox())!;
    expect(mapBox.height).toBeGreaterThanOrEqual(240);
    expect(confirmBox.y + confirmBox.height).toBeLessThanOrEqual(588);
  }
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await expect(page.getByLabel('Photo (optional)')).toBeVisible();
  await capture('review', { budget: 0, primarySelector: '.report-confirm' });
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await expect(page.getByRole('heading', { name: 'Report saved', level: 1 })).toBeVisible();
  const project = await page.getByRole('link', { name: 'Open project timeline' }).getAttribute('href');
  const jobSuffix = project!.split('/').at(-1) + '-J1';
  const bridge = page.getByRole('region', { name: 'Repair bridge' });
  await expect(bridge).toContainText('PWD');
  await capture('saved', { primarySelector: '.saved-report .button' });
  await bridge.evaluate(element => element.scrollIntoView({ block: 'start' }));
  await capture('saved-bridge', { keepScroll: true });
  await page.getByRole('link', { name: 'Open project timeline' }).click();
  await expect(bridge).toBeVisible();
  await capture('citizen-report');
  await page.getByRole('link', { name: 'My reports', exact: true }).click();
  await expect(page.getByRole('region', { name: 'In progress', exact: true })).toBeVisible();
  await capture('reports');
  const recent = page.getByRole('region', { name: 'In progress', exact: true });
  await expect(recent.getByRole('article')).toHaveCount(3);
  await recent.locator('summary').press('Enter');
  await expect(recent.getByRole('article')).toHaveCount(9);
  await recent.locator('summary').press('Enter');
  await expect(recent.getByRole('article')).toHaveCount(3);

  await side('DJB');
  const djbJob = page.getByRole('article').filter({ has: page.locator(`a[href$="/jobs/${jobSuffix}"]`) });
  await page.locator('.desk-tabs').getByRole('button', { name: /^Offered / }).click();
  if (!(await djbJob.isVisible())) await page.getByRole('region', { name: 'Offered', exact: true }).getByText('See all', { exact: true }).click();
  await expect(djbJob.getByRole('region', { name: 'Repair bridge' })).toContainText('Next · PWD');
  await capture('desk');
  await page.evaluate(() => localStorage.setItem('civic-demo-day', '2090-01-01'));
  await page.reload();
  await expect(page.locator('.desk-tabs').getByRole('button', { name: /^Late \([1-9]/ })).toBeVisible();
  await capture('late-desk');
  await page.evaluate(() => localStorage.removeItem('civic-demo-day'));
  await page.reload();
  await page.locator('.desk-tabs').getByRole('button', { name: /^Offered / }).click();
  if (!(await djbJob.isVisible())) await page.getByRole('region', { name: 'Offered', exact: true }).getByText('See all', { exact: true }).click();
  await djbJob.getByRole('link', { name: 'Open job' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'sewer repair' })).toBeVisible();
  await capture('job');
  await page.getByRole('button', { name: 'Accept', exact: true }).click();
  await page.getByRole('button', { name: 'Start work' }).click();
  await page.getByRole('button', { name: 'Confirm start work' }).click();
  const history = page.locator('.opened-job .history-panel');
  await expect(history.locator('[data-history] li')).toHaveCount(3);
  const showAll = history.getByText('Show all', { exact: true });
  await expect(showAll).toBeVisible();
  await history.locator('summary').press('Enter');
  await expect(history.getByText('Project received', { exact: true })).toBeVisible();
  await history.locator('summary').press('Enter');
  await expect(history.getByText('Project received', { exact: true })).toBeHidden();

  await page.getByRole('button', { name: 'Submit proof', exact: true }).click();
  await page.getByLabel('Proof note').fill('The fictional sewer is clear.');
  await page.getByLabel('Was the road dug up for this work?').selectOption('false');
  await page.getByLabel('The work area and result were checked').check();
  await page.getByLabel('Completion photo').setInputFiles('src/assets/sample-proof.png');
  await page.getByRole('button', { name: 'Confirm submit proof' }).click();
  await expect(page.locator('.opened-job .status-tag')).toContainText('Waiting for a check');
  await side('Inspector');
  await page.locator('.desk-tabs').getByRole('button', { name: /^Proof checks / }).click();
  await expect(page.getByRole('region', { name: 'Proof checks', exact: true })).toContainText('sewer repair');
  await capture('inspector-desk');
  await page.getByRole('region', { name: 'Proof checks', exact: true }).getByRole('button', { name: 'Pass check' }).first().click();
  await expect(page.getByText(/Check passed. Now offered:/)).toBeVisible();
  await page.locator('.desk-tabs').getByRole('button', { name: /^Site checks / }).click();
  const site = page.getByRole('region', { name: 'Site checks', exact: true });
  await site.getByRole('link', { name: 'Open job' }).first().click();
  await page.getByRole('button', { name: 'Record site check' }).click();
  await expect(page.getByLabel('What did you find on site?')).toBeVisible();
  await page.locator('.desk-editor').evaluate(element => element.scrollIntoView({ block: 'start' }));
  await capture('site-check', { keepScroll: true });

  await page.goto('/shared/' + shareToken);
  await expect(page.getByText('Public project · Read only')).toBeVisible();
  await capture('shared');
  await page.goto('/shared/' + 'b'.repeat(64));
  await expect(page.getByRole('alert')).toBeVisible();
  await capture('shared-error');
  await side('Citizen');
  await page.goto('/citizen/closures');
  await expect(page.getByRole('heading', { name: 'Closures' })).toBeVisible();
  await capture('closures-direct');

  let releaseReports: () => void = () => {};
  const pendingReports = new Promise<void>(resolveReports => { releaseReports = resolveReports; });
  await page.route('https://civic-demo-backend.example/functions/v1/project-action', async route => {
    const request = route.request();
    if (request.method() !== 'POST' || request.postDataJSON().kind !== 'view') return route.fallback();
    await pendingReports;
    return route.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } });
  });
  await page.getByRole('link', { name: 'My reports' }).click();
  try {
    await expect(page.getByRole('status').getByText('Loading projects…')).toBeVisible();
    await capture('reports-loading');
  } finally {
    releaseReports();
  }
  await expect(page.getByRole('heading', { name: 'No reports yet' })).toBeVisible();
  await capture('reports-empty');
});
