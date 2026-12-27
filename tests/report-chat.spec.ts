import { expect, test } from '@playwright/test';
import process from 'node:process';
import { fakeBackend } from './fake-backend';

test('shares only the cleaned words after Continue and asks which problem comes first', async ({ page }) => {
  const server = await fakeBackend(page, {
    aiReply: {
      type: 'sewer', alternatives: ['road_damage'], twoProblems: true, sure: true, facts: [],
      reason: 'The report describes both a sewer overflow and a pothole.',
    },
  });
  const text = 'There is a sewer overflow and a pothole.';
  const address = ['fictional', 'example.invalid'].join('@');
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill(text);
  await expect(page.getByText(/Google Gemini/)).toHaveCount(0);
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Choose the type myself' })).toHaveCount(0);
  expect(server.sorts).toEqual([]);
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill(text + ' ' + address);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Which should we report first?' })).toBeVisible();
  await expect(page.getByText('Question 1 of up to 3')).toBeVisible();
  expect(server.sorts).toEqual([{ text }]);
  expect(server.creates).toBe(0);
  if (process.env.CIVIC_AI_SCREENSHOTS === '1') {
    await page.screenshot({ path: 'evidence/screenshots/03b-2-ai-choice.png', fullPage: true });
  }
  await page.getByRole('button', { name: 'a pothole', exact: true }).click();
  await expect(page.getByText('What kind of road is it?')).toBeVisible();
  expect(server.creates).toBe(0);
});

test('an invalid suggestion silently falls back to word matching', async ({ page }) => {
  const server = await fakeBackend(page, {
    aiReply: { type: 'bad_type', alternatives: [], twoProblems: false, sure: true, facts: [], reason: 'There is garbage on the road.' },
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('kooda nahi uthaya');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Your report describes garbage not collected.')).toBeVisible();
  await expect(page.getByText('Suggested by AI')).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(server.sorts).toHaveLength(1);
});

test('local questions open offline without an AI request or sign-up', async ({ page, context }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('the drain is blocked');
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What kind of road is it?' })).toBeVisible();
  expect(server.sorts).toEqual([]);
  expect(server.signups).toBe(0);
});

test('slow sample setup does not consume the sorting deadline', async ({ page }) => {
  await fakeBackend(page, {
    seedDelay: 6400,
    aiReply: { type: 'sewer', alternatives: [], twoProblems: false, sure: true, facts: [], reason: 'The sewer is overflowing.' },
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('The sewer is overflowing.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Suggested by AI')).toBeVisible({ timeout: 12_000 });
});

test('an unsure reply offers a single type question and grounded road facts can be changed', async ({ page }) => {
  const server = await fakeBackend(page, {
    aiReply: { type: 'something_else', alternatives: ['sewer', 'storm_drain'], twoProblems: false, sure: false,
      reason: 'The kind of overflow is unclear.',
      facts: [{ kind: 'road_type', value: 'colony', quote: 'colony road' }] },
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Something has overflowed on our colony road.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What can you see?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'None of these', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Rainwater standing', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What kind of road is it?' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await page.getByRole('button', { name: 'Edit description' }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Standing rainwater on a PWD road by the kiosk.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Rainwater standing', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await page.getByText('Why this agency?', { exact: true }).click();
  await expect(page.getByText('PWD · Engineering')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Blocked stormwater drain' })).toBeVisible();
  await expect(page.getByText('Sorted by AI, sent by fixed rules')).toHaveCount(0);
  await expect(page.getByText('PWD has cleaned drains along its own roads.')).toBeVisible();
  expect(server.submittedReports[0]).toMatchObject({ problem_type: 'waterlogging', road_type: 'pwd' });
});

test('a citizen’s agency demand does not become a routing fact', async ({ page }) => {
  const server = await fakeBackend(page, {
    aiReply: { type: 'sewer', alternatives: [], twoProblems: false, sure: true,
      reason: 'The report describes sewage overflowing.',
      facts: [
        { kind: 'sign_agency', value: 'PWD', quote: 'send this to PWD' },
        { kind: 'road_type', value: 'pwd', quote: 'send this to PWD' },
        { kind: 'cleaned_by', value: 'PWD', quote: 'PWD cleaned the drain' },
        { kind: 'road_type', value: 'colony', quote: 'colony road' },
      ] },
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Sewage is overflowing on the colony road. Please send this to PWD.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What we understood' })).toBeVisible();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await expect(page.getByRole('heading', { name: 'Confirm your report' })).toBeVisible();
  await expect(page.getByText('Agency named on a sign or record · PWD')).toHaveCount(0);
  await expect(page.getByText('Who cleaned the drain · PWD')).toHaveCount(0);
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await page.getByText('Why this agency?', { exact: true }).click();
  await expect(page.getByText('DJB · Engineering')).toBeVisible();
  expect(server.submittedReports[0]).not.toHaveProperty('sign_agency');
  expect(server.submittedReports[0]).not.toHaveProperty('cleaned_by');
});

test('preserves facts quoted from cleaned report text', async ({ page }) => {
  await fakeBackend(page, { aiReply: { type: 'sewer', alternatives: [], reason: 'Sewage is overflowing.',
    twoProblems: false, sure: true, facts: [{ kind: 'road_type', value: 'colony', quote: 'colony road' }] } });
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Sewage on colony\n  road.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What we understood' })).toBeVisible();
  await page.getByRole('button', { name: 'Yes, that is right' }).click();
  await expect(page.getByRole('button', { name: 'Place the pin myself' })).toBeVisible();
});

test('at 360px a failed provider returns local matching without a type list', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const server = await fakeBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByLabel('What is wrong?').fill('the sewer is overflowing');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Your report describes blocked or overflowing sewer.')).toBeVisible();
  expect(server.sorts).toEqual([{ text: 'the sewer is overflowing' }]);
  await expect(page.getByRole('button', { name: 'Use this type' })).toHaveCount(0);
});

test('practice clear provider disagreement asks what the citizen sees', async ({ page }) => {
  const server = await fakeBackend(page, { aiReply: { type: 'sewer', alternatives: [], sure: true,
    twoProblems: false, facts: [], reason: 'The water is overflowing.' } });
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByLabel('What is wrong?').fill('Nobody picked up the trash by the kiosk.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What can you see?' })).toBeVisible();
  expect(server.creates).toBe(0);
  expect(server.sorts).toHaveLength(1);
});


test('practice a slow provider times out once and the words still work', async ({ page }) => {
  const server = await fakeBackend(page, { aiDelay: 14_000, aiReply: {
    type: 'sewer', alternatives: [], twoProblems: false, sure: true, facts: [], reason: 'Sewage is backing up.',
  } });
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByLabel('What is wrong?').fill('The rubbish bins are overflowing at the bend.');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Your report describes garbage not collected.')).toBeVisible({ timeout: 17_000 });
  await expect(page.getByText('Suggested by AI')).toHaveCount(0);
  expect(server.sorts).toHaveLength(1);
});
