import { expect, test } from '@playwright/test';
import process from 'node:process';
import { fakeBackend } from './fake-backend';

test('asks before sharing only the cleaned words and has the citizen choose the first problem', async ({ page }) => {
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
  await expect(page.getByText(/Google Gemini/)).toBeVisible();
  await expect(page.getByText(/operator may disable either service/)).toBeVisible();
  expect(server.sorts).toEqual([]);
  if (process.env.CIVIC_AI_SCREENSHOTS === '1') {
    await page.screenshot({ path: 'evidence/screenshots/03b-2-ai-consent.png', fullPage: true });
  }
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill(text + ' ' + address);
  await page.getByRole('checkbox', { name: 'I am 18 or older, and I am not in the EEA, Switzerland or the UK.' }).check();
  await page.getByRole('button', { name: 'Ask AI to suggest a type' }).click();
  await expect(page.getByRole('heading', { name: 'Which problem should we report first?' })).toBeVisible();
  await expect(page.getByText('Suggested by AI')).toBeVisible();
  expect(server.sorts).toEqual([{ text, aiConsent: true }]);
  expect(server.creates).toBe(0);
  if (process.env.CIVIC_AI_SCREENSHOTS === '1') {
    await page.screenshot({ path: 'evidence/screenshots/03b-2-ai-choice.png', fullPage: true });
  }
  await page.getByRole('button', { name: 'Damaged road or pothole', exact: true }).click();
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
  await page.getByRole('checkbox', { name: 'I am 18 or older, and I am not in the EEA, Switzerland or the UK.' }).check();
  await page.getByRole('button', { name: 'Ask AI to suggest a type' }).click();
  await expect(page.getByRole('heading', { name: 'Garbage not collected' })).toBeVisible();
  await expect(page.getByText('Suggested by AI')).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(server.sorts).toHaveLength(1);
});

test('manual type selection opens the categories without an AI request or sign-up', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('the drain is blocked');
  await page.getByRole('button', { name: 'Choose the type myself' }).click();
  await expect(page.getByRole('button', { name: 'Water or sewage' })).toBeVisible();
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
  await page.getByRole('checkbox', { name: 'I am 18 or older, and I am not in the EEA, Switzerland or the UK.' }).check();
  await page.getByRole('button', { name: 'Ask AI to suggest a type' }).click();
  await expect(page.getByText('Suggested by AI')).toBeVisible({ timeout: 12_000 });
});

test('an unsure reply offers a type question and the citizen supplies road facts', async ({ page }) => {
  const server = await fakeBackend(page, {
    aiReply: { type: 'something_else', alternatives: ['sewer', 'storm_drain'], twoProblems: false, sure: false,
      reason: 'The kind of overflow is unclear.',
      facts: [{ kind: 'road_type', value: 'colony', quote: 'colony road' }] },
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Something has overflowed on our colony road.');
  await page.getByRole('checkbox', { name: 'I am 18 or older, and I am not in the EEA, Switzerland or the UK.' }).check();
  await page.getByRole('button', { name: 'Ask AI to suggest a type' }).click();
  await expect(page.getByRole('heading', { name: 'Which problem best fits?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Something else', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Blocked stormwater drain', exact: true }).click();
  await expect(page.getByText('What kind of road is it?', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Colony road' }).click();
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await expect(page.getByRole('heading', { name: 'What we understood' })).toBeVisible();
  await page.getByRole('button', { name: 'Change what we understood' }).click();
  await page.getByLabel('Kind of road').selectOption('pwd');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await expect(page.getByText('PWD · Engineering')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Blocked stormwater drain' })).toBeVisible();
  await expect(page.getByText('Sorted by AI, sent by fixed rules')).toBeVisible();
  await expect(page.getByText('PWD historically cleaned drains along its roads.')).toBeVisible();
  expect(server.submittedReports[0]).toMatchObject({ problem_type: 'storm_drain', road_type: 'pwd' });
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
  await page.getByRole('checkbox', { name: 'I am 18 or older, and I am not in the EEA, Switzerland or the UK.' }).check();
  await page.getByRole('button', { name: 'Ask AI to suggest a type' }).click();
  await page.getByRole('button', { name: 'Use this type' }).click();
  await page.getByRole('button', { name: 'Colony road' }).click();
  await page.getByRole('button', { name: 'Place the pin myself' }).click();
  await page.getByRole('button', { name: 'Confirm pin' }).click();
  await expect(page.getByRole('heading', { name: 'What we understood' })).toBeVisible();
  await expect(page.getByText('Agency named on a sign or record · PWD')).toHaveCount(0);
  await expect(page.getByText('Who cleaned the drain · PWD')).toHaveCount(0);
  await page.getByRole('button', { name: 'Confirm report' }).click();
  await expect(page.getByText('DJB · Engineering')).toBeVisible();
  expect(server.submittedReports[0]).not.toHaveProperty('sign_agency');
  expect(server.submittedReports[0]).not.toHaveProperty('cleaned_by');
});

test('asks the citizen for road facts even when the suggestion contains them', async ({ page }) => {
  await fakeBackend(page, { aiReply: { type: 'sewer', alternatives: [], reason: 'Sewage is overflowing.',
    twoProblems: false, sure: true, facts: [{ kind: 'road_type', value: 'colony', quote: 'colony road' }] } });
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('Sewage on colony\n  road.');
  await page.getByRole('checkbox', { name: 'I am 18 or older, and I am not in the EEA, Switzerland or the UK.' }).check();
  await page.getByRole('button', { name: 'Ask AI to suggest a type' }).click();
  await page.getByRole('button', { name: 'Use this type' }).click();
  await expect(page.getByText('What kind of road is it?')).toBeVisible();
});

test('at 360px the unticked statement uses local matching without sending words', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const server = await fakeBackend(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Citizen', exact: true }).click();
  await page.getByLabel('What is wrong?').fill('the sewer is overflowing');
  const statement = page.getByRole('checkbox', { name: 'I am 18 or older, and I am not in the EEA, Switzerland or the UK.' });
  await expect(statement).not.toBeChecked();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Blocked or overflowing sewer' })).toBeVisible();
  expect(server.sorts).toEqual([]);
});
