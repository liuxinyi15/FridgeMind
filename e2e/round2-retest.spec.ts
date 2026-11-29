import { expect, test } from '@playwright/test';

test('Round-2 retest is separate, seeded and resettable', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore a separate demo fridge' }).click();
  await page.goto('/settings');
  await expect(page.getByRole('link', { name: /Round 2 Retest/ })).toBeVisible();
  await page.getByRole('link', { name: /Round 2 Retest/ }).click();
  await expect(page).toHaveURL(/\/settings\/research\/retest$/);
  await page.getByLabel('Participant ID').fill('R2-P01');
  await page.getByLabel(/Researcher note/).fill('Technical retest');
  await page.getByRole('button', { name: 'Start retest' }).click();
  await expect(page.getByRole('heading', { name: 'Activation' })).toBeVisible();
  await page.getByRole('button', { name: 'Start task' }).click();
  await expect(page.getByRole('complementary', { name: 'Study task controls' })).toBeVisible();
  await page.goto('/settings/research/retest');
  await expect(page.getByRole('heading', { name: 'Task in progress' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset current task' }).click();
  await expect(page.getByRole('complementary', { name: 'Study task controls' })).toBeVisible();
  await page.getByRole('button', { name: 'I’m finished' }).click();
  await expect(page.getByRole('heading', { name: 'Quick feedback' })).toBeVisible();
  await page.getByRole('group', { name: /Ease/ }).getByRole('radio').nth(4).check();
  await page.getByRole('group', { name: /Confidence/ }).getByRole('radio').nth(3).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Low-friction food entry' })).toBeVisible();

  await page.goto('/settings/research/usability');
  await expect(page).toHaveURL(/\/$/);
});
