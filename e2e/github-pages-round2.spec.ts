import { expect, test } from '@playwright/test';

const publicUrl = process.env.PUBLIC_ROUND2_URL;

test('deployed Round-2 participant URL refreshes and exports in an isolated browser context', async ({ page }) => {
  test.skip(!publicUrl, 'Set PUBLIC_ROUND2_URL to verify the deployed GitHub Pages entry point.');
  await page.goto(publicUrl!);
  await expect(page.getByRole('heading', { name: 'FridgeMind usability study' })).toBeVisible();
  await expect(page.getByLabel('Participant ID')).toHaveValue('P06');
  await expect(page.getByText('Round 2 retest')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Participant ID')).toHaveValue('P06');
  await page.getByRole('button', { name: 'Start Round 2' }).click();

  for (let task = 1; task <= 7; task += 1) {
    await page.getByRole('button', { name: 'Begin task' }).click();
    if (task === 1) {
      await page.reload();
      await expect(page.getByRole('complementary', { name: 'Study task controls' })).toBeVisible();
    }
    await page.getByRole('button', { name: 'I’m finished' }).click();
    await expect(page).toHaveURL(/\/FridgeMind\/test\?participant=P06&round=2$/);
    await page.getByRole('radio', { name: '5 — Very easy' }).check();
    await page.getByRole('group', { name: /How confident/ }).getByLabel('4').check();
    await page.getByRole('button', { name: task === 7 ? 'Finish study' : 'Next task' }).click();
  }

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export study data' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('FridgeMind_Round2_P06.json');
  const stream = await download.createReadStream();
  let json = '';
  for await (const chunk of stream) json += chunk.toString();
  const payload = JSON.parse(json);
  expect(payload).toMatchObject({ study: 'FridgeMind Round 2 Retest', version: 'round-2', participantId: 'P06' });
  expect(payload.tasks).toHaveLength(7);
  await expect(page.getByText('Results exported')).toBeVisible();
});
