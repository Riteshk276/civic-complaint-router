import { test, expect, type Page } from '@playwright/test';
import { todayInDelhi } from '../src/demo-date';
import { fakeBackend, firstProject, shareToken } from './fake-backend';

const role = (page: Page, value: string) => page.getByLabel('View as').selectOption(value);
const demoJob = (page: Page, job: string) =>
  page.getByRole('article').filter({ hasText: 'DEMO01' }).filter({ has: page.getByRole('heading', { name: job, exact: true }) });

async function work(page: Page, job: string) {
  const card = demoJob(page, job);
  await card.getByRole('button', { name: 'Accept', exact: true }).click();
  await card.getByRole('button', { name: 'Start work' }).click();
  await card.getByRole('button', { name: 'Submit proof', exact: true }).click();
  await card.getByLabel('Proof note').fill('Fictional repair complete.');
  await card.getByLabel('The work area and result were checked').check();
  await card.getByLabel('Use sample picture').check();
  await card.getByRole('button', { name: 'Confirm submit proof' }).click();
  await expect(card.getByText('Waiting for a check')).toBeVisible();
}

test('reports at phone width when location permission is refused', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: (_success: unknown, denied: (error: { code: number }) => void) => denied({ code: 1 }) },
    });
  });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill("कूड़ा hasn't been collected");
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Suggested because your report contains “कूड़ा”.')).toBeVisible();
  await page.getByRole('button', { name: 'Use this type' }).click();
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText(/Your location is unavailable/)).toBeVisible();
  const map = page.getByRole('region', { name: /Pin map/ });
  await expect(map).toBeVisible();
  await expect(map).toHaveCSS('isolation', 'isolate');
  await map.focus();
  await map.press('ArrowRight');
  await expect(page.getByLabel('Longitude')).toHaveValue('77.2091');
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await expect(page.getByRole('heading', { name: 'Report saved' })).toBeVisible();
  await expect(page.getByText('MCD · Sanitation')).toBeVisible();
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  const firstCard = page.getByRole('article').first();
  await expect(firstCard.getByRole('heading', { name: 'Garbage not collected' })).toBeVisible();
  await expect(firstCard).toContainText('Demo Ward A');
  await expect(firstCard).toContainText('With MCD');
  expect(server.creates).toBe(1);
  expect(server.signups).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('DEMO01 moves from MCD to DJB and back through two checks to Fixed', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/agency');
  await role(page, 'MCD');
  const drain = demoJob(page, 'storm drain cleaning');
  await drain.getByRole('button', { name: 'Not ours', exact: true }).click();
  await drain.getByLabel('Reason', { exact: true }).fill('This is a demo sewer line.');
  await drain.getByLabel('Responsible agency').selectOption('DJB');
  await drain.getByLabel('Correct the problem type (optional)').selectOption('sewer');
  await drain.getByRole('button', { name: 'Confirm not ours' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Job moved to DJB.' })).toBeVisible();
  await role(page, 'DJB');
  await work(page, 'sewer repair');
  await role(page, 'Inspector');
  await demoJob(page, 'sewer repair').getByRole('button', { name: 'Pass check' }).click();
  await expect(page.getByText('Check passed. Now offered: road rebuilding to MCD.')).toBeVisible();
  await role(page, 'MCD');
  await work(page, 'road rebuilding');
  await role(page, 'Inspector');
  await demoJob(page, 'road rebuilding').getByRole('button', { name: 'Pass check' }).click();
  await expect(page.getByText('Check passed. The citizen can now confirm the repair.')).toBeVisible();
  await role(page, 'Citizen');
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  await page.getByRole('link', { name: 'Demo Road A', exact: true }).click();
  await expect(page.getByText('Job moved · MCD → DJB')).toBeVisible();
  await expect(page.getByAltText('Fictional illustration of a finished road repair')).toHaveCount(2);
  await page.getByRole('button', { name: 'Fixed', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Confirmed fixed' })).toBeVisible();
  expect(server.actions.filter(action => action.type === 'pass')).toHaveLength(2);
  expect(server.signups).toBe(1);
});

test('shared timeline uses public output without signing in', async ({ page }) => {
  const server = await fakeBackend(page);
  const privateCalls: string[] = [];
  page.on('request', request => {
    if (/\/auth\/v1\/|\/rest\/v1\/|\/storage\/v1\//.test(request.url())) privateCalls.push(request.url());
  });
  await page.goto('/shared/' + shareToken);
  await expect(page.getByText('Public project · Read only')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Blocked stormwater drain' })).toBeVisible();
  await expect(page.getByLabel('View as')).toHaveCount(0);
  await expect(page.getByText('Dirty water is spilling out', { exact: false })).toHaveCount(0);
  expect(privateCalls).toEqual([]);
  expect(server.signups).toBe(0);
});

test('refreshes a valid project deep link and rejects a bad ID', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/projects/' + firstProject);
  await expect(page.getByRole('heading', { name: 'Blocked stormwater drain' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Blocked stormwater drain' })).toBeVisible();
  expect(server.signups).toBe(1);
  await page.goto('/projects/not-an-id');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('a double tap sends one action ID', async ({ page }) => {
  const server = await fakeBackend(page, { delayAction: true });
  await page.goto('/agency');
  await role(page, 'MCD');
  const drain = demoJob(page, 'storm drain cleaning');
  await drain.getByRole('button', { name: 'Accept', exact: true }).evaluate(button => {
    (button as HTMLButtonElement).click();
    (button as HTMLButtonElement).click();
  });
  await expect(drain.getByRole('button', { name: 'Start work' })).toBeVisible();
  expect(server.actions.map(action => action.type)).toEqual(['accept']);
  expect(server.actions[0].id).toMatch(/^[a-f0-9-]{36}$/);
});

test('locates the device, then submits only the moved and confirmed pin', async ({ context, page }) => {
  const server = await fakeBackend(page);
  await context.grantPermissions(['geolocation']);
  const device = { latitude: 28.662347, longitude: 77.118765, accuracy: 12 };
  await context.setGeolocation(device);
  await page.goto('/');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('garbage beside the fictional crossing');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Use this type' }).click();
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByLabel('Latitude')).toHaveValue(String(device.latitude));
  await expect(page.getByLabel('Longitude')).toHaveValue(String(device.longitude));
  await expect(page.getByText('Location accuracy about 12 m.')).toBeVisible();
  expect(server.submittedReports).toHaveLength(0);
  await page.getByLabel('Longitude').fill('77.119');
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await expect(page.getByRole('heading', { name: 'Report saved' })).toBeVisible();
  expect(server.submittedReports[0].pin).toEqual({ lat: device.latitude, lon: 77.119 });
});

test('silt keeps the first cleaner answer and asks a different follow-up', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('सफाई के बाद गाद');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Use this type' }).click();
  const cleaner = 'Who cleaned the sewer or drain?';
  await expect(page.getByText(cleaner, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'DJB', exact: true }).click();
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await expect(page.getByText(cleaner, { exact: true })).toHaveCount(0);
  await expect(page.getByText('Does a sign name who looks after this drain?', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'I’m not sure' }).click();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await expect(page.getByText('DJB · Engineering')).toBeVisible();
  expect(server.submittedReports[0]).toMatchObject({ cleaned_by: 'DJB', follow_up: {} });
});

test('Reset and a fresh visit both clear the saved future date', async ({ page }) => {
  await fakeBackend(page, { expiredFirstVisit: true });
  await page.goto('/');
  await page.getByText('Demo settings', { exact: true }).click();
  const date = page.getByLabel('Demo date');
  const future = '2090-01-01';
  await date.fill(future);
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await dialog.getByRole('button', { name: 'Start a fresh visit' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(date).toHaveValue(todayInDelhi());
  await date.fill(future);
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await dialog.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(date).toHaveValue(todayInDelhi());
  await page.reload();
  await page.getByText('Demo settings', { exact: true }).click();
  await expect(date).toHaveValue(todayInDelhi());
});
