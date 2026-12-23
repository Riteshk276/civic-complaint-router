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
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill(text);
  await expect(page.getByText(/outside AI service/)).toBeVisible();
  expect(server.sorts).toEqual([]);
  if (process.env.CIVIC_AI_SCREENSHOTS === '1') {
    await page.screenshot({ path: 'evidence/screenshots/03b-2-ai-consent.png', fullPage: true });
  }
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill(text + ' ' + address);
  await page.getByRole('button', { name: 'Ask AI to suggest a type' }).click();
  await expect(page.getByRole('heading', { name: 'Which problem should we report first?' })).toBeVisible();
  await expect(page.getByText('Suggested by AI')).toBeVisible();
  expect(server.sorts).toEqual([{ text }]);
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
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('kooda nahi uthaya');
  await page.getByRole('button', { name: 'Ask AI to suggest a type' }).click();
  await expect(page.getByRole('heading', { name: 'Garbage not collected' })).toBeVisible();
  await expect(page.getByText('Suggested by AI')).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(server.sorts).toHaveLength(1);
});

test('manual type selection opens the categories without an AI request or sign-up', async ({ page }) => {
  const server = await fakeBackend(page);
  await page.goto('/');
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
  await page.getByRole('textbox', { name: 'What is wrong?' }).fill('The sewer is overflowing.');
  await page.getByRole('button', { name: 'Ask AI to suggest a type' }).click();
  await expect(page.getByText('Suggested by AI')).toBeVisible({ timeout: 12_000 });
});
