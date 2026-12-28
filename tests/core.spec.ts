import process from 'node:process';
import { test, expect, type Page } from '@playwright/test';
import knowledge from '../data/sorting-knowledge.json' with { type: 'json' };
import { todayInDelhi } from '../src/demo-date';
import { fakeBackend, firstProject, shareToken } from './fake-backend';

async function role(page: Page, value: string) {
  const switchSide = page.getByRole('link', { name: 'Switch side' });
  if (await switchSide.count()) await switchSide.click();
  const agency = value !== 'Citizen';
  if (agency) await page.getByRole('button', { name: 'Agency', exact: true }).click();
  await page.getByRole('button', { name: value, exact: true }).click();
  await expect(page).toHaveURL(agency ? new RegExp('/agency/' + value.toLowerCase() + '$') : /\/citizen$/);
  if (agency) await expect(page.getByRole('heading', { name: value === 'Inspector' ? 'Inspector’s desk' : 'My desk', exact: true })).toBeVisible();
}
const demoJob = (page: Page, job: string) =>
  page.getByRole('article').filter({ hasText: 'DEMO01' }).filter({ has: page.getByRole('heading', { name: job, exact: true }) });

async function openGroup(page: Page, name: string, card?: ReturnType<Page['locator']>) {
  await page.locator('.desk-tabs').getByRole('button', { name: new RegExp('^' + name + ' [()]') }).click();
  if (card && !(await card.isVisible())) {
    const seeAll = page.getByRole('region', { name, exact: true }).getByText('See all', { exact: true });
    if (await seeAll.isVisible()) await seeAll.click();
  }
}

async function work(page: Page, job: string) {
  const card = demoJob(page, job);
  await card.getByRole('button', { name: 'Accept', exact: true }).click();
  await card.getByRole('button', { name: 'Start work' }).click();
  await card.getByRole('button', { name: 'Confirm start work' }).click();
  await card.getByRole('button', { name: 'Submit proof', exact: true }).click();
  await card.getByLabel('Proof note').fill('Fictional repair complete.');
  if (job !== 'road rebuilding') await card.getByLabel('Was the road dug up for this work?').selectOption('true');
  await card.getByLabel('The work area and result were checked').check();
  await card.getByLabel('Use sample picture').check();
  await card.getByRole('button', { name: 'Confirm submit proof' }).click();
  await expect(card.getByText('Waiting for a check')).toBeVisible();
}

async function passWholeCheck(card: ReturnType<Page['locator']>) {
  await openGroup(card.page(), 'Proof checks', card);
  await card.getByRole('button', { name: 'Pass check', exact: true }).click();
  await card.getByLabel('Is the whole problem in this report fixed?').selectOption('true');
  await card.getByRole('button', { name: 'Confirm pass check' }).click();
}

test('reports at phone width when location permission is refused', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: (_success: unknown, denied: (error: { code: number }) => void) => denied({ code: 1 }) },
    });
  });
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill("कूड़ा hasn't been collected");
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Your report describes garbage not collected.')).toBeVisible();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText(/Your location is unavailable/)).toBeVisible();
  const map = page.getByRole('region', { name: /Pin map/ });
  await expect(map).toBeVisible();
  expect((await map.boundingBox())!.height).toBeGreaterThanOrEqual(240);
  await expect(map).toHaveCSS('isolation', 'isolate');
  await map.focus();
  await map.press('ArrowRight');
  await expect(page.getByLabel('Longitude')).toHaveValue('77.2091');
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await expect(page.getByRole('heading', { name: 'Report saved' })).toBeVisible();
  await page.getByText('Why this agency?', { exact: true }).click();
  await expect(page.getByText('MCD · Sanitation')).toBeVisible();
  await page.getByRole('link', { name: 'My reports', exact: true }).click();
  const firstCard = page.getByRole('article').first();
  await expect(firstCard.getByRole('heading', { name: 'Garbage not collected' })).toBeVisible();
  await expect(firstCard).toContainText('Demo Ward A');
  await expect(firstCard).toContainText('With MCD');
  expect(server.creates).toBe(1);
  expect(server.signups).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('DEMO01 starts with DJB and hands rebuilding to MCD before citizen confirmation', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
  await role(page, 'MCD');
  for (const groupName of ['Late', 'Offered', 'Active', 'Waiting', 'Done']) {
    await openGroup(page, groupName, demoJob(page, 'storm drain cleaning'));
    await expect(demoJob(page, 'storm drain cleaning')).toHaveCount(0);
  }
  await role(page, 'DJB');
  const sewer = demoJob(page, 'sewer repair');
  await expect(sewer.getByRole('button')).toHaveText(['See earlier findings', 'Accept']);
  await expect(page.getByRole('button', { name: 'Not ours' })).toHaveCount(0);
  if (process.env.CIVIC_ROUTING_SCREENSHOTS === '1') {
    await sewer.screenshot({ path: 'evidence/screenshots/03b-2b-agency-desk.png' });
  }
  await work(page, 'sewer repair');
  await role(page, 'Inspector');
  await passWholeCheck(sewer);
  await expect(page.getByText('Check passed. Now offered: road rebuilding to MCD.')).toBeVisible();
  await role(page, 'MCD');
  await work(page, 'road rebuilding');
  await role(page, 'Inspector');
  await passWholeCheck(demoJob(page, 'road rebuilding'));
  await expect(page.getByText('Check passed. The citizen can now confirm the repair.')).toBeVisible();
  await role(page, 'Citizen');
  await page.getByRole('link', { name: 'My reports', exact: true }).click();
  await page.getByRole('link', { name: 'Demo Road A', exact: true }).click();
  await expect(page.getByAltText('Fictional illustration of a finished road repair')).toHaveCount(2);
  await page.getByRole('button', { name: 'Fixed', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Confirmed fixed' })).toBeVisible();
  expect(server.actions.filter(action => action.type === 'pass')).toHaveLength(2);
});

test('a citizen sewer report reaches Confirmed fixed without anyone selecting an agency', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Dirty water that smells of sewage is coming up from the drain on our colony road.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await expect(page.getByRole('heading', { name: 'What kind of road is it?' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  if (process.env.CIVIC_ROUTING_SCREENSHOTS === '1') {
    await page.screenshot({ path: 'evidence/screenshots/03b-2b-report.png', fullPage: true });
  }
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await page.getByText('Why this agency?', { exact: true }).click();
  await expect(page.getByText('DJB · Engineering')).toBeVisible();
  const link = await page.getByRole('link', { name: 'Open project timeline' }).getAttribute('href');
  expect(server.submittedReports[0]).toMatchObject({ problem_type: 'sewer', road_type: 'colony' });

  for (const [agency, kind] of [['DJB', 'sewer repair'], ['MCD', 'road rebuilding']]) {
    await role(page, agency);
    const projectId = link!.split('/').at(-1);
    const jobId = projectId + (agency === 'DJB' ? '-J1' : '-J2');
    const card = page.getByRole('article').filter({ has: page.locator('a[href$="/jobs/' + jobId + '"]') })
      .filter({ has: page.getByRole('heading', { name: kind, exact: true }) });
    await card.getByRole('button', { name: 'Accept', exact: true }).click();
    await card.getByRole('button', { name: 'Start work', exact: true }).click();
    await card.getByRole('button', { name: 'Confirm start work' }).click();
    await card.getByRole('button', { name: 'Submit proof', exact: true }).click();
    await card.getByLabel('Proof note').fill('Fictional repair completed and checked.');
    if (agency === 'DJB') await card.getByLabel('Was the road dug up for this work?').selectOption('true');
    await card.getByLabel('The work area and result were checked').check();
    await card.getByLabel('Completion photo').setInputFiles('src/assets/sample-proof.png');
    await card.getByRole('button', { name: 'Confirm submit proof' }).click();
    await role(page, 'Inspector');
    await passWholeCheck(card);
    await expect(page.getByText(agency === 'DJB' ? 'Check passed. Now offered: road rebuilding to MCD.'
      : 'Check passed. The citizen can now confirm the repair.')).toBeVisible();
  }
  await role(page, 'Citizen');
  await page.goto(link!);
  await expect(page.getByRole('img', { name: 'Completion proof photo' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Fixed', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Confirmed fixed' })).toBeVisible();
});

test('DEMO07 stays with the Inspector until the broken pipe is recorded with proof', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Inspector');
  const card = page.getByRole('article').filter({ hasText: 'DEMO07' });
  await card.getByText('Job details', { exact: true }).click();
  await expect(card.getByText('Possible agencies · DJB and MCD and PWD')).toBeVisible();
  await card.getByRole('button', { name: 'Record site check' }).click();
  await card.getByLabel('What did you find on site?').selectOption('water_leak');
  await card.getByLabel('What kind of road is it?').selectOption('colony');
  await expect(card.getByRole('button', { name: 'Confirm record site check' })).toBeDisabled();
  await card.getByLabel('Proof note').fill('The fictional pipe is broken.');
  await card.getByLabel('I inspected the asset on site').check();
  await card.getByLabel('Use sample picture').check();
  if (process.env.CIVIC_ROUTING_SCREENSHOTS === '1') {
    await card.screenshot({ path: 'evidence/screenshots/03b-2b-site-check.png' });
  }
  await card.getByRole('button', { name: 'Confirm record site check' }).click();
  await expect(page.getByText('Site check saved. Job offered to DJB.')).toBeVisible();
  await role(page, 'DJB');
  await page.getByRole('region', { name: 'Offered', exact: true }).getByText('See all', { exact: true }).click();
  await expect(card.getByRole('heading', { name: 'pipe repair' })).toBeVisible();
});

test('shared timeline uses public output without signing in', async ({ page }) => {
  const server = await fakeBackend(page);
  const privateCalls: string[] = [];
  page.on('request', request => {
    if (/\/auth\/v1\/|\/rest\/v1\/|\/storage\/v1\//.test(request.url())) privateCalls.push(request.url());
  });
  await page.goto('/shared/' + shareToken);
  await expect(page.getByText('Public project · Read only')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Blocked or overflowing sewer' })).toBeVisible();
  await expect(page.getByLabel('View as')).toHaveCount(0);
  await expect(page.getByText('Dirty water that smells of sewage', { exact: false })).toHaveCount(0);
  expect(privateCalls).toEqual([]);
  expect(server.signups).toBe(0);
});

test('refreshes a valid project deep link and rejects a bad ID', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  await page.goto('/projects/' + firstProject);
  await expect(page.getByRole('heading', { name: 'Blocked or overflowing sewer' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Blocked or overflowing sewer' })).toBeVisible();
  expect(server.signups).toBe(1);
  await page.goto('/projects/not-an-id');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('a double tap sends one action ID', async ({ page }) => {
  const server = await fakeBackend(page, { delayAction: true });
  await page.goto('/');
  await role(page, 'DJB');
  const drain = demoJob(page, 'sewer repair');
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
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('garbage beside the fictional crossing');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  const tile = page.waitForRequest(request => request.url().startsWith('https://tile.openstreetmap.org/16/'), { timeout: 5000 });
  await page.getByRole('button', { name: 'Use my location' }).click();
  const radius = new URL((await tile).url()).pathname;
  const [, zoom, x, y] = radius.split('/');
  const expectedX = (device.longitude + 180) / 360 * 2 ** Number(zoom);
  const expectedY = (1 - Math.asinh(Math.tan(device.latitude * Math.PI / 180)) / Math.PI) / 2 * 2 ** Number(zoom);
  expect(Math.abs(Number(x) - expectedX)).toBeLessThan(3);
  expect(Math.abs(Number(y.replace('.png', '')) - expectedY)).toBeLessThan(3);
  await expect(page.getByText('OpenStreetMap can see the approximate area you view.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'OpenStreetMap contributors' })).toBeVisible();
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

test('silt keeps the cleaner answer and routes directly', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('सफाई के बाद गाद');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const cleaner = knowledge.questions.find(question => question.id === 'cleaner')!.prompt;
  await expect(page.getByText(cleaner, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delhi Jal Board', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  const requestedStreetTiles = page.waitForRequest(
    request => request.url().startsWith('https://tile.openstreetmap.org/16/'), { timeout: 5000 },
  );
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await requestedStreetTiles;
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await expect(page.getByText(cleaner, { exact: true })).toHaveCount(0);
  await expect(page.getByText('Does a sign name who looks after this drain?', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await page.getByText('Why this agency?', { exact: true }).click();
  await expect(page.getByText('DJB · Engineering')).toBeVisible();
  expect(server.submittedReports[0]).toMatchObject({ cleaned_by: 'DJB' });
});

const futureDate = '2090-01-01';
const savedDate = (page: Page) => page.evaluate(() => localStorage.getItem('civic-demo-day'));
async function setSavedDate(page: Page) {
  await page.evaluate(day => localStorage.setItem('civic-demo-day', day), futureDate);
  await page.reload();
  await expect(page.getByRole('link', { name: 'Switch side' })).toBeVisible();
}

test('a fresh visit clears a previous visit report draft', async ({ page }) => {
  await fakeBackend(page, { expiredFirstVisit: true });
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Fictional words for an expired visit');
  await page.getByRole('link', { name: 'My reports', exact: true }).click();
  await page.getByRole('button', { name: 'Start a fresh visit' }).click();
  await page.getByRole('link', { name: 'Report', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'What is wrong?' })).toHaveValue('');
});

test('Reset and a fresh visit both clear the saved future date', async ({ page }) => {
  await fakeBackend(page, { expiredFirstVisit: true });
  await page.goto('/');
  await role(page, 'DJB');
  await expect(page.getByRole('heading', { name: 'My desk' })).toBeVisible();
  await expect(page.getByText('Demo settings', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Demo date')).toHaveCount(0);
  await setSavedDate(page);
  expect(await savedDate(page)).toBe(futureDate);
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await dialog.getByRole('button', { name: 'Start a fresh visit' }).click();
  await expect(dialog).toHaveCount(0);
  expect(await savedDate(page)).toBe(todayInDelhi());
  await setSavedDate(page);
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await dialog.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(await savedDate(page)).toBe(todayInDelhi());
  await page.reload();
  expect(await savedDate(page)).toBe(todayInDelhi());
});

test('word matching asks the citizen to choose when two problems fit equally well', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Potholes and rubbish by the crossing');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Which should we report first?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Use this type' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Potholes', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'rubbish by the crossing' })).toBeVisible();
  await expect(page.getByRole('button', { name: "I'm not sure" })).toBeVisible();
  expect(server.creates).toBe(0);
});

test('wrong side addresses return to entry before requesting any private data', async ({ page }) => {
  const server = await fakeBackend(page);
  const privateCalls: string[] = [];
  page.on('request', request => {
    if (/civic-demo-backend[.]example/.test(request.url())) privateCalls.push(request.url());
  });
  for (const path of ['/citizen/reports', '/agency/djb', '/agency/djb/jobs/' + firstProject + '-J1']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Choose a side' })).toBeVisible();
  }
  await role(page, 'Citizen');
  await page.goto('/agency/djb');
  await expect(page).toHaveURL(/\/$/);
  expect(privateCalls).toEqual([]);
  expect(server.signups).toBe(0);
  await role(page, 'DJB');
  await expect(demoJob(page, 'sewer repair')).toBeVisible();
  const callsWithDjb = privateCalls.length;
  await page.goto('/agency/pwd/closures');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  expect(privateCalls).toHaveLength(callsWithDjb);
  await page.goto('/agency/unknown');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('switching keeps the demo date and reset works from both sides', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Reset demo', exact: true })).toBeVisible();
  await role(page, 'Citizen');
  await setSavedDate(page);
  for (const side of ['DJB', 'Citizen']) {
    await role(page, side);
    expect(await savedDate(page)).toBe(futureDate);
    const sewer = demoJob(page, 'sewer repair');
    if (side === 'DJB') {
      await expect(sewer.getByText(/ · Late$/)).toBeVisible();
      await expect(sewer.getByText(/^Escalates to/)).toBeVisible();
      await sewer.getByRole('button', { name: 'Accept', exact: true }).click();
      await expect(sewer.getByRole('button', { name: 'Start work' })).toBeVisible();
    } else {
      await expect(page.getByRole('button', { name: 'Reset demo', exact: true })).toHaveCount(0);
      await page.getByRole('link', { name: 'My reports', exact: true }).click();
    }
    await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Reset demo', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(await savedDate(page)).toBe(todayInDelhi());
    if (side === 'DJB') {
      await expect(sewer.getByRole('button', { name: 'Accept', exact: true })).toBeVisible();
      await sewer.getByText('Job details', { exact: true }).click();
      await expect(sewer.getByText(/^Escalation contact/)).toBeVisible();
      await expect(sewer.getByText(/^Escalates to/)).toHaveCount(0);
    }
    await setSavedDate(page);
  }
});

test('practice a new visit shows a late sample on today’s real Delhi date', async ({ page }) => {
  await fakeBackend(page, { historicalSeedDates: true });
  await page.goto('/');
  expect(await savedDate(page)).toBeNull();
  await role(page, 'DJB');
  await expect(demoJob(page, 'sewer repair').getByText(/ · Late$/)).toBeVisible();
  expect(await savedDate(page)).toBeNull();
});

test('entry, citizen and both desk types fit a 360 px phone', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  const capture = async (name: string) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    if (process.env.CIVIC_SIDE_SCREENSHOTS === '1') {
      await page.screenshot({ path: 'evidence/screenshots/03b-2c-' + name + '.png' });
    }
  };
  await expect(page.getByRole('heading', { name: 'Choose a side' })).toBeVisible();
  await capture('entry');
  await role(page, 'Citizen');
  await expect(page.getByRole('textbox', { name: 'What is wrong?' })).toBeVisible();
  await capture('citizen');
  await role(page, 'DJB');
  await expect(demoJob(page, 'sewer repair')).toBeVisible();
  await capture('agency');
  await role(page, 'Inspector');
  await expect(page.getByRole('button', { name: 'Record site check' }).first()).toBeVisible();
  await capture('inspector');
});

test('a joined pipe and side drain report reaches Fixed on a 360 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const server = await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  const words = 'Sewage is overflowing through a broken pipe beside the fictional side drain on a colony road.';
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill(words);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await expect(page.getByRole('heading', { name: 'What kind of road is it?' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await expect(page.getByText('The agency with the job sees your words, photo and pin.')).toBeVisible();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  const link = await page.getByRole('link', { name: 'Open project timeline' }).getAttribute('href');
  const project = link!.split('/').at(-1);
  const job = (number: number) =>
    page.getByRole('article').filter({ has: page.locator(`a[href$="/jobs/${project}-J${number}"]`) });
  const proof = async (card: ReturnType<Page['locator']>, note: string) => {
    await card.getByLabel('Proof note').fill(note);
    await card.getByLabel('Completion photo').setInputFiles('src/assets/sample-proof.png');
  };
  const submit = async (number: number, agency: string) => {
    await role(page, agency);
    const card = job(number);
    await card.getByRole('button', { name: 'Accept', exact: true }).click();
    await card.getByRole('button', { name: 'Start work', exact: true }).click();
    await card.getByRole('button', { name: 'Confirm start work' }).click();
    await card.getByRole('button', { name: 'Submit proof', exact: true }).click();
    await proof(card, 'Sample work passed on the fictional lane.');
    await card.getByLabel('Was the road dug up for this work?').selectOption('false');
    await card.getByLabel('The work area and result were checked').check();
    await card.getByRole('button', { name: 'Confirm submit proof' }).click();
  };
  await role(page, 'DJB');
  await job(1).getByRole('button', { name: 'Accept', exact: true }).click();
  await job(1).getByRole('button', { name: 'Start work', exact: true }).click();
  await job(1).getByLabel('What did you find on site?').selectOption('multiple');
  await job(1).locator('input[type=checkbox]').nth(0).check();
  await job(1).locator('input[type=checkbox]').nth(2).check();
  await proof(job(1), 'The sewer pipe and the side drain both need work.');
  await job(1).getByRole('button', { name: 'Confirm start work' }).click();
  await role(page, 'Inspector');
  await job(1).getByRole('button', { name: 'Record site check' }).click();
  await expect(job(1).getByText('Which must be done first?')).toBeVisible();
  await proof(job(1), 'The sewer pipe must be repaired before clearing the sample side drain.');
  await job(1).getByLabel('I inspected the asset on site').check();
  if (process.env.CITYSETU_03E_SCREENSHOTS === '1') {
    await job(1).getByText('Which must be done first?').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'evidence/screenshots/03e-linked-parts-phone.png' });
  }
  await job(1).getByRole('button', { name: 'Confirm record site check' }).click();
  await role(page, 'MCD');
  await openGroup(page, 'Waiting', job(2));
  await expect(job(2).getByText('Waiting', { exact: true })).toBeVisible();
  await expect(job(2).getByRole('button', { name: 'See earlier findings' })).toHaveCount(0);
  await submit(1, 'DJB');
  await role(page, 'Inspector');
  await openGroup(page, 'Proof checks', job(1));
  await job(1).getByRole('button', { name: 'Pass check', exact: true }).click();
  await role(page, 'MCD');
  await job(2).getByRole('link', { name: 'Open job' }).click();
  await expect(page).toHaveURL(new RegExp('/agency/mcd/jobs/' + project + '-J2$'));
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('button', { name: 'See earlier findings' }).click();
  await expect(page.getByRole('region', { name: 'From the citizen' })).toContainText(words);
  await expect(page.getByRole('region', { name: 'From earlier agencies' })).toContainText('Proof passed');
  await page.locator('.opened-job').getByText('Job details', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Open map' })).toHaveAttribute('rel', 'noreferrer');
  await submit(2, 'MCD');
  await role(page, 'Inspector');
  await openGroup(page, 'Proof checks', job(2));
  await job(2).getByRole('button', { name: 'Pass check', exact: true }).click();
  await expect(job(2).getByText(words, { exact: true })).toBeVisible();
  if (process.env.CITYSETU_03E_SCREENSHOTS === '1') {
    await job(2).getByLabel('Is the whole problem in this report fixed?').scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'evidence/screenshots/03e-whole-check-phone.png' });
  }
  await job(2).getByLabel('Is the whole problem in this report fixed?').selectOption('true');
  await job(2).getByRole('button', { name: 'Confirm pass check' }).click();
  await role(page, 'Citizen');
  await page.goto(link!);
  await page.getByRole('button', { name: 'Fixed', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Confirmed fixed' })).toBeVisible();
  expect(server.actions.filter(action => action.type === 'pass').map(action => action.wholeFixed)).toEqual([undefined, true]);
});


test('switching immediately after a slow photo save shows the Inspector site check', async ({ page }) => {
  await fakeBackend(page, { saveDelay: 1500 });
  await page.goto('/');
  await role(page, 'DJB');
  const card = demoJob(page, 'sewer repair');
  await card.getByRole('button', { name: 'Accept', exact: true }).click();
  await card.getByRole('button', { name: 'Start work', exact: true }).click();
  await card.getByLabel('What did you find on site?').selectOption('multiple');
  await card.getByRole('checkbox', { name: 'Blocked or overflowing sewer' }).check();
  await card.getByRole('checkbox', { name: 'Blocked stormwater drain' }).check();
  await card.getByLabel('Proof note').fill('Fictional site finding');
  await card.getByLabel('Completion photo').setInputFiles('src/assets/sample-proof.png');
  await expect(card.getByRole('img', { name: 'Selected photo preview' })).toBeVisible();
  await card.getByRole('button', { name: 'Confirm start work' }).click();
  await role(page, 'Inspector');
  await expect(demoJob(page, 'sewer repair').getByRole('button', { name: 'Record site check' })).toBeVisible({ timeout: 10000 });
});

for (const knownRoad of [true, false]) {
  test('practice two covers at 360 px with ' + (knownRoad ? 'a confirmed road' : 'an unsure road'), async ({ page }) => {
    const server = await fakeBackend(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    await role(page, 'Citizen');
    await page.getByLabel('What is wrong?').fill('Dirty water is coming out of the side drain and the middle cover.');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByText('Question 1 of up to 3')).toBeVisible();
    await page.getByRole('button', { name: 'Both', exact: true }).click();
    await expect(page.getByText('Question 2 of up to 3')).toBeVisible();
    await page.getByRole('button', { name: knownRoad ? 'There is a PWD board' : "I'm not sure", exact: true }).click();
    await page.getByRole('button', { name: 'Yes, that is right' }).click();
    await page.getByRole('button', { name: 'Place the pin myself' }).click();
    await page.getByRole('button', { name: 'Confirm pin' }).click();
    if (!knownRoad) {
      await expect(page.getByRole('button', { name: 'Confirm report' })).toBeDisabled();
      await page.locator('input[type=file]').setInputFiles('src/assets/sample-proof.png');
    }
    await page.getByRole('button', { name: 'Confirm report' }).click();
    await expect(page.getByRole('heading', { name: 'Report saved' })).toBeVisible();
    expect(server.creates).toBe(1);
    if (knownRoad) {
      const url = await page.getByRole('link', { name: 'Open project timeline' }).getAttribute('href');
      const id = url!.split('/').at(-1);
      const job = (number: number) => page.getByRole('article').filter({ has: page.locator('a[href$="/jobs/' + id + '-J' + number + '"]') });
      await role(page, 'DJB');
      await expect(job(1).getByRole('heading', { name: 'sewer repair' })).toBeVisible();
      await expect(job(1).getByRole('button', { name: 'Accept' })).toBeVisible();
      await role(page, 'PWD');
      await openGroup(page, 'Waiting', job(2));
      await expect(job(2).getByRole('heading', { name: 'storm drain cleaning' })).toBeVisible();
      await expect(job(2).getByRole('button', { name: 'Accept' })).toHaveCount(0);
    } else {
      await expect(page.getByRole('region', { name: 'Report summary' }).getByText('The Inspector will check the site before an agency is assigned.')).toBeVisible();
      await role(page, 'Inspector');
      await expect(page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'site check', exact: true }) })
        .getByRole('button', { name: 'Record site check' })).toBeVisible();
    }
  });
}

test('practice two rejected summaries need a pin and a photo before inspection', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByLabel('What is wrong?').fill('The bins are overflowing by the bend.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'No, that is not it' }).click();
  await expect(page.getByRole('heading', { name: 'What can you see?' })).toBeVisible();
  await page.getByRole('button', { name: 'None of these' }).click();
  await page.getByRole('button', { name: 'No, that is not it' }).click();
  await page.getByRole('button', { name: 'Continue without a pin' }).click();
  await expect(page.getByRole('button', { name: 'Confirm report' })).toBeDisabled();
  await expect(page.getByLabel('Photo (required)')).toBeVisible();
  expect(server.creates).toBe(0);
  await page.getByRole('button', { name: 'Edit location' }).click();
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await page.locator('input[type=file]').setInputFiles('src/assets/sample-proof.png');
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await expect(page.getByRole('region', { name: 'Report summary' }).getByText('The Inspector will check the site before an agency is assigned.')).toBeVisible();
  expect(server.creates).toBe(1);
});


for (const omitLinkedJobs of [false, true]) {
  test('desk works ' + (omitLinkedJobs ? 'without the linked summary' : 'with the linked summary as information only'), async ({ page }) => {
    const server = await fakeBackend(page, { omitLinkedJobs });
    await page.goto('/');
    await role(page, 'Citizen');
    await page.getByRole('textbox', { name: 'What is wrong?' }).fill('A leaking pipe sits under a sunken road on a PWD road.');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Yes, that is right' }).click();
    await page.getByRole('button', { name: 'Place the pin myself' }).click();
    await page.getByRole('button', { name: 'Confirm pin' }).click();
    await page.getByRole('button', { name: 'Confirm report' }).click();
    await expect(page.getByRole('heading', { name: 'Report saved', level: 1 })).toBeVisible();
    await expect(page.getByText('Why this agency?', { exact: true })).toBeVisible();
    await expect(page.getByText('Confidence', { exact: false })).not.toBeVisible();

    await role(page, 'DJB');
    const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'pipe repair', exact: true }) });
    await expect(card).toHaveCount(1);
    const bridge = card.getByRole('region', { name: 'Repair bridge' });
    if (omitLinkedJobs) await expect(bridge).toHaveCount(0);
    else {
      await expect(bridge).toContainText('Now · DJB');
      await expect(bridge).toContainText('Next · PWD');
      await expect(bridge).toContainText('waits for the earlier repairs and checks');
      await expect(bridge.getByRole('button')).toHaveCount(0);
      await expect(page.getByRole('region', { name: 'Waiting', exact: true }).getByRole('article')).toHaveCount(0);
    }
    await card.getByRole('link', { name: 'Open job' }).click();
    await expect(page.getByRole('heading', { name: 'pipe repair', level: 1 })).toBeVisible();
    await page.getByRole('button', { name: 'Accept', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Start work', exact: true })).toBeVisible();
    expect(server.actions.map(action => action.actor)).toEqual(['DJB']);
  });
}


test('desk group controls stay visible at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await fakeBackend(page);
  await page.goto('/');
  for (const [desk, names] of [['DJB', ['Late', 'Offered', 'Active', 'Waiting', 'Done']], ['Inspector', ['Late', 'Site checks', 'Proof checks', 'Done']]] as const) {
    await role(page, desk);
    const controls = page.locator('.desk-tabs');
    for (const name of names) {
      const button = controls.getByRole('button', { name: new RegExp('^' + name + ' [()]') });
      await expect(button).toBeInViewport();
    }
  }
});


test('desk follows an accepted job into Active', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  await role(page, 'DJB');
  const first = demoJob(page, 'sewer repair');
  await first.getByRole('button', { name: 'Accept', exact: true }).click();
  await openGroup(page, 'Offered');
  const card = page.getByRole('article').filter({ hasText: 'DEMO02' });
  if (!(await card.isVisible())) await page.getByRole('region', { name: 'Offered', exact: true }).getByText('See all', { exact: true }).click();
  await expect(page.locator('.desk-tabs').getByRole('button', { name: /^Active \([1-9]/ })).toBeVisible();
  await card.getByRole('button', { name: 'Accept', exact: true }).click();
  await expect(card.getByRole('button', { name: 'Start work', exact: true })).toBeVisible();
  await expect(page.locator('.desk-tabs').getByRole('button', { name: /^Active / })).toHaveAttribute('aria-pressed', 'true');
});


test('desk form explains missing proof and restores focus on cancel', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  await role(page, 'DJB');
  const card = demoJob(page, 'sewer repair');
  await card.getByRole('button', { name: 'Accept', exact: true }).click();
  await card.getByRole('button', { name: 'Start work', exact: true }).click();
  await card.getByRole('button', { name: 'Confirm start work' }).click();
  const opener = card.getByRole('button', { name: 'Submit proof', exact: true });
  await opener.click();
  await expect(card.getByText('Enter a proof note.')).toBeVisible();
  await expect(card.getByText('Tick the inspection checkbox.')).toBeVisible();
  await card.getByLabel('Proof note').fill('Work is complete.');
  await expect(card.getByText('Enter a proof note.')).toHaveCount(0);
  await card.getByRole('button', { name: 'Cancel' }).focus();
  await page.keyboard.press('Enter');
  await expect(opener).toBeFocused();
});

for (const size of [{ width: 360, height: 640 }, { width: 1440, height: 900 }]) {
  test(`stage 5 pin guidance and closure routes at ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await fakeBackend(page);
    await page.goto('/');
    await role(page, 'Citizen');
    await page.getByLabel('What is wrong?').fill('garbage by the road');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Yes, that is right' }).click();
    await page.getByRole('button', { name: 'Place the pin myself' }).click();
    const map = page.getByRole('region', { name: /Pin map/ });
    expect((await map.boundingBox())!.height).toBeGreaterThanOrEqual(240);
    await page.getByLabel('Latitude').fill('28.61');
    await page.getByLabel('Longitude').fill('77.34');
    const confirm = page.getByRole('button', { name: 'Confirm pin' });
    const border = page.getByLabel('This pin is near the Delhi border. I checked its position.');
    await expect(confirm).toBeDisabled();
    await expect(border).toBeInViewport();
    await expect(confirm).toBeInViewport();
    if (size.width === 360) {
      const buttonBox = (await confirm.boundingBox())!;
      const menuBox = (await page.getByRole('navigation', { name: 'Main menu' }).boundingBox())!;
      expect(buttonBox.y + buttonBox.height).toBeLessThanOrEqual(menuBox.y);
    }
    await border.check();
    await expect(confirm).toBeEnabled();
    await page.getByLabel('Latitude').fill('999');
    await expect(confirm).toBeDisabled();
    await expect(page.getByText('Enter a latitude from −90 to 90 and a longitude from −180 to 180.')).toBeInViewport();
    await expect(confirm).toBeInViewport();
    for (const path of ['/closures', '/citizen/closures', '/agency/djb/closures']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    }
  });

  test(`stage 5 desk actions and finished report at ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await fakeBackend(page, { emptyCitizenDetails: true });
    await page.goto('/');
    await role(page, 'DJB');
    const card = demoJob(page, 'sewer repair');
    await card.getByRole('button', { name: 'Accept', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Job accepted.' })).toBeVisible();
    await card.getByRole('button', { name: 'Start work', exact: true }).click();
    await card.getByRole('button', { name: 'Confirm start work' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Work started.' })).toBeVisible();
    const openProof = card.getByRole('button', { name: 'Submit proof', exact: true });
    await openProof.click();
    await expect(card.getByText('Enter a proof note.')).toBeVisible();
    await card.getByRole('button', { name: 'Cancel' }).focus();
    await page.keyboard.press('Enter');
    await expect(openProof).toBeFocused();
    await openProof.click();
    await card.getByLabel('Proof note').fill('Fictional work completed.');
    await card.getByLabel('Was the road dug up for this work?').selectOption('true');
    await card.getByLabel('The work area and result were checked').check();
    await card.getByLabel('Use sample picture').check();
    await card.getByRole('button', { name: 'Confirm submit proof' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Proof submitted.' })).toBeVisible();
    await role(page, 'Inspector');
    await openGroup(page, 'Proof checks', card);
    await card.getByRole('button', { name: 'Pass check', exact: true }).click();
    await expect(card.getByText('From the citizen', { exact: true })).toHaveCount(0);
    await expect(card.getByText('Say whether the whole problem is fixed.')).toBeVisible();
    await card.getByRole('button', { name: 'Cancel' }).click();
    await card.getByRole('button', { name: 'Send back', exact: true }).click();
    await expect(card.getByText('Enter a reason.')).toBeVisible();
    await card.getByLabel('Reason').fill('More work is needed.');
    await expect(card.getByText('Enter a reason.')).toHaveCount(0);
    await card.getByRole('button', { name: 'Cancel' }).click();
    await passWholeCheck(card);
    await role(page, 'MCD');
    await work(page, 'road rebuilding');
    await role(page, 'Inspector');
    await passWholeCheck(demoJob(page, 'road rebuilding'));
    await role(page, 'Citizen');
    await page.goto('/citizen/reports/' + firstProject);
    await page.getByRole('button', { name: 'Fixed', exact: true }).click();
    await page.getByRole('link', { name: 'My reports', exact: true }).click();
    const finished = page.getByRole('article').filter({ hasText: 'DEMO01' });
    await expect(finished).toContainText('Finished');
    await expect(finished).not.toContainText('With No active job');
    await finished.getByRole('link').click();
    await expect(page.locator('.project-progress').getByText('Who has it now')).toBeVisible();
    await expect(page.getByText('No active job')).toHaveCount(0);
    await page.goto('/shared/' + shareToken);
    await expect(page.getByText('No active job')).toHaveCount(0);
    await expect(page.getByText('Finished', { exact: true })).toBeVisible();
    await page.goto('/citizen/reports/' + firstProject);
    await page.getByText('Original report', { exact: true }).click();
    await expect(page.getByText('Confirmed pin · 28.601, 77.201')).toBeVisible();
  });
}

for (const size of [{ width: 360, height: 640 }, { width: 1440, height: 900 }]) {
  test(`stage 5 photo and inspector site check at ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await fakeBackend(page, { emptyCitizenDetails: true });
    await page.goto('/');
    await role(page, 'Citizen');
    await page.getByLabel('What is wrong?').fill('The bins are overflowing by the bend.');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'No, that is not it' }).click();
    await page.getByRole('button', { name: 'None of these' }).click();
    await page.getByRole('button', { name: 'No, that is not it' }).click();
    await page.getByRole('button', { name: 'Place the pin myself' }).click();
    await page.getByRole('button', { name: 'Confirm pin' }).click();
    await expect(page.getByLabel('Photo (required)')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirm report' })).toBeDisabled();
    await page.getByLabel('Photo (required)').setInputFiles('src/assets/sample-proof.png');
    await page.getByRole('button', { name: 'Confirm report' }).click();
    await role(page, 'Inspector');
    const site = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'site check', exact: true }) }).first();
    await site.getByRole('button', { name: 'Record site check', exact: true }).click();
    await expect(site.getByText('From the citizen', { exact: true })).toHaveCount(0);
    await expect(site.getByText('Choose what you found on site.')).toBeVisible();
    await expect(site.getByText('Enter a proof note.')).toBeVisible();
    await expect(site.getByText('Tick the inspection checkbox.')).toBeVisible();
    await site.getByLabel('Proof note').fill('The fictional site was inspected.');
    await expect(site.getByText('Enter a proof note.')).toHaveCount(0);
  });
}

for (const size of [{ width: 360, height: 640 }, { width: 1440, height: 900 }]) {
  test(`crew records and ends a lane closure at ${size.width} × ${size.height}`, async ({ page }, testInfo) => {
    await page.setViewportSize(size);
    await fakeBackend(page);
    await page.goto('/');
    await role(page, 'DJB');
    const card = demoJob(page, 'sewer repair');
    const endDay = todayInDelhi(new Date(Date.now() + 86_400_000));
    const proofButton = card.getByRole('button', { name: 'Submit proof', exact: true });
    const road = page.locator('.project-progress').getByText('Road', { exact: true });
    const reportPath = '/citizen/reports/' + firstProject;
    const sharedPath = '/shared/' + shareToken;
    const takeScreenshot = async (name: string) => {
      if (process.env.CIVIC_ROUTING_SCREENSHOTS === '1') {
        await page.screenshot({ path: testInfo.outputPath(name + '.png') });
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
    };

    await card.getByRole('button', { name: 'Accept', exact: true }).click();
    await card.getByRole('button', { name: 'Start work', exact: true }).click();
    const status = card.getByLabel('Is the road open while you work?');
    const end = card.getByLabel('Until when? (Delhi time)');
    await expect(status).toHaveValue('open');
    await expect(end).toHaveCount(0);
    await status.selectOption('partial');
    await end.fill(endDay + 'T18:00');
    await end.scrollIntoViewIfNeeded();
    await takeScreenshot('crew-start');
    await card.getByRole('button', { name: 'Confirm start work' }).click();
    await expect(proofButton).toBeVisible();

    await role(page, 'Citizen');
    for (const [name, path] of [['citizen', reportPath], ['shared', sharedPath]]) {
      await page.goto(path);
      await expect(road).toBeVisible();
      await expect(page.locator('.project-progress').getByText(/^Partly closed until .* 6 PM$/)).toBeVisible();
      await road.scrollIntoViewIfNeeded();
      await takeScreenshot(name);
    }

    await page.goto('/');
    await role(page, 'DJB');
    await openGroup(page, 'Active', card);
    await proofButton.click();
    const reopened = card.getByLabel('The road is open again');
    await expect(reopened).not.toBeChecked();
    await reopened.check();
    await takeScreenshot('crew-proof');
    await card.getByLabel('Proof note').fill('Fictional repair complete.');
    await card.getByLabel('Was the road dug up for this work?').selectOption('false');
    await card.getByLabel('The work area and result were checked').check();
    await card.getByLabel('Use sample picture').check();
    await card.getByRole('button', { name: 'Confirm submit proof' }).click();
    await expect(card.getByText('Waiting for a check')).toBeVisible();

    await role(page, 'Citizen');
    for (const path of [reportPath, sharedPath]) {
      await page.goto(path);
      await expect(page.locator('.project-progress')).toBeVisible();
      await expect(road).toHaveCount(0);
    }
  });
}

test('a report without a pin explains that no agency will handle it', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Dirty water that smells of sewage is coming up from the round cover in the middle of our colony road.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await page.getByRole('button', { name: 'Continue without a pin' }).click();
  await page.getByRole('button', { name: "I'm not sure" }).click();
  await expect(page.getByText(/Without a pin, no agency/)).toBeVisible();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await expect(page.getByText('No agency assigned', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Open project timeline' }).click();
  await expect(page.getByText('No agency assigned', { exact: true })).toBeVisible();
  await expect(page.getByText('This report has no pin, so no agency can handle it. You can make a new report with a pin.', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'My reports', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Finished', exact: true })).not.toContainText('Awaiting routing');
});

test('an unfinished description survives navigation and reload', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  const words = 'A fictional broken street light';
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill(words);
  await page.getByRole('link', { name: 'My reports', exact: true }).click();
  await page.goBack();
  await expect(page.getByRole('textbox', { name: 'What is wrong?' })).toHaveValue(words);
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'What is wrong?' })).toHaveValue(words);
  await page.getByRole('link', { name: 'My reports', exact: true }).click();
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset demo', exact: true }).click();
  await page.getByRole('link', { name: 'Report', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'What is wrong?' })).toHaveValue('');
});

test('reports outside Delhi are not listed as finished', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Dirty water that smells of sewage is coming up from the round cover in the middle of our colony road.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByLabel('Latitude').fill('28.4595');
  await page.getByLabel('Longitude').fill('77.0266');
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await page.getByRole('link', { name: 'Open project timeline' }).click();
  await expect(page.getByText('No agency assigned', { exact: true })).toBeVisible();
  await expect(page.getByText(/This place is outside the Delhi demo/)).toBeVisible();
});

for (const withPin of [false, true]) {
  test(`unsupported reports have a consistent public status (pin: ${withPin})`, async ({ page }) => {
    await fakeBackend(page);
    await page.goto('/');
    await role(page, 'Citizen');
    const words = 'A stray dog bit a child in our lane.';
    await page.getByRole('textbox', { name: 'What is wrong?' }).fill(words);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Yes, that is right' }).click();
    if (withPin) {
      await page.getByRole('button', { name: 'Place the pin myself' }).click();
      await page.getByRole('button', { name: 'Confirm pin' }).click();
    } else {
      await page.getByRole('button', { name: 'Continue without a pin' }).click();
      await page.getByRole('button', { name: "I'm not sure" }).click();
    }
    await page.getByRole('button', { name: 'Confirm report' }).click();
    await expect(page.getByRole('heading', { name: 'Not assigned' })).toBeVisible();
    await expect(page.getByText('This demo does not handle this kind of problem yet.', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Open project timeline' }).click();
    await expect(page.locator('.project-progress')).toContainText('No agency assigned');
    await expect(page.locator('.project-progress')).toContainText('Not assigned');
    await page.getByRole('button', { name: 'Create share link' }).click();
    await page.getByRole('link', { name: 'Open shared page' }).click();
    await expect(page.locator('.project-progress')).toContainText('No agency can handle this report');
    await expect(page.locator('.project-progress')).toContainText('Not assigned');
    await expect(page.locator('body')).not.toContainText(words);
  });
}

for (const size of [{ width: 360, height: 640 }, { width: 1440, height: 900 }]) {
  test(`unassigned report screens fit at ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await fakeBackend(page);
    await page.goto('/');
    await role(page, 'Citizen');
    await page.getByRole('textbox', { name: 'What is wrong?' }).fill('A stray dog bit a child in our lane.');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Yes, that is right' }).click();
    await page.getByRole('button', { name: 'Continue without a pin' }).click();
    await page.getByRole('button', { name: "I'm not sure" }).click();
    const capture = async (name: string) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
      await page.screenshot({ path: `/tmp/citysetu-${size.width}-${name}.png`, fullPage: true });
    };
    await capture('review');
    await page.getByRole('button', { name: 'Confirm report' }).click();
    await expect(page.getByRole('heading', { name: 'Report saved' })).toBeVisible();
    await capture('result');
    await page.getByRole('link', { name: 'Open project timeline' }).click();
    await expect(page.locator('.project-progress')).toContainText('No agency assigned');
    await capture('timeline');
    await page.getByRole('button', { name: 'Create share link' }).click();
    await page.getByRole('link', { name: 'Open shared page' }).click();
    await expect(page.getByText('Public project · Read only')).toBeVisible();
    await capture('shared');
    await page.goBack();
    await page.getByRole('link', { name: 'My reports', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Not assigned' })).toContainText('No agency assigned');
    await capture('reports');
  });
}

test('the sample description survives reloading before saving', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('An older unfinished description');
  await page.getByRole('button', { name: 'Try a sample report' }).click();
  const words = await page.locator('.review-words p').first().innerText();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'What is wrong?' })).toHaveValue(words);
});

test('the remaining separate description survives reloading after making another report', async ({ page }) => {
  await fakeBackend(page);
  await page.goto('/');
  await role(page, 'Citizen');
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Potholes and rubbish by the crossing');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'rubbish by the crossing' }).click();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await page.getByRole('button', { name: 'Make another report' }).click();
  await expect(page.getByRole('textbox', { name: 'What is wrong?' })).toHaveValue('Potholes');
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'What is wrong?' })).toHaveValue('Potholes');
});

for (const scenario of ['no pin', 'outside', 'not handled'] as const) {
  test(`the citizen sees the specific reason for ${scenario}`, async ({ page }) => {
    await fakeBackend(page); await page.goto('/'); await role(page, 'Citizen');
    const text = scenario === 'not handled' ? 'A stray dog bit a child in our lane.'
      : 'Dirty water that smells of sewage is coming up from the round cover in the middle of our colony road.';
    const reason = scenario === 'not handled' ? 'This demo does not handle this kind of problem yet.'
      : scenario === 'outside' ? 'This place is outside the Delhi demo. No agency will receive this report.'
        : 'Without a pin, no agency can handle this report. Set a pin before saving; you cannot add one later.';
    await page.getByRole('textbox', { name: 'What is wrong?' }).fill(text);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('button', { name: 'Yes, that is right' }).click();
    if (scenario === 'outside') {
      await page.getByRole('button', { name: 'Place the pin myself' }).click();
      await page.getByLabel('Latitude').fill('28.4595'); await page.getByLabel('Longitude').fill('77.0266');
      await page.getByRole('button', { name: 'Confirm pin' }).click();
    } else {
      await page.getByRole('button', { name: 'Continue without a pin' }).click();
      await page.getByRole('button', { name: "I'm not sure" }).click();
    }
    await expect(page.getByText(reason, { exact: true })).toBeVisible();
    if (scenario !== 'no pin') await expect(page.getByText('The agency with the job sees your words, photo and pin.')).toHaveCount(0);
    await page.getByRole('button', { name: 'Confirm report' }).click();
    const savedReason = scenario === 'no pin' ? 'This report has no pin, so no agency can handle it. You can make a new report with a pin.' : reason;
    await expect(page.getByText(savedReason, { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Open project timeline' }).click();
    await expect(page.getByText(savedReason, { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'My reports', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Not assigned' })).toContainText(savedReason);
  });
}

for (const viewport of [{ width: 360, height: 640 }, { width: 1440, height: 900 }]) {
  test(`entry explains the demo and keeps both choices visible at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const intro = page.locator('.entry-intro');
    await expect(intro).toContainText(/Delhi/);
    for (const agency of ['MCD', 'DJB', 'PWD']) await expect(intro).toContainText(agency);
    for (const name of ['Citizen', 'Agency']) {
      const button = page.getByRole('button', { name, exact: true });
      await expect(button).toBeVisible();
      const box = await button.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
