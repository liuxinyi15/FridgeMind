import { expect, test } from '@playwright/test';

async function answerRound2Ratings(page: import('@playwright/test').Page, final: boolean) {
  await page.getByRole('radio', { name: '5 — Very easy' }).check();
  await page.getByRole('group', { name: /How confident/ }).getByLabel('4').check();
  await page.getByRole('button', { name: final ? 'Finish study' : 'Next task' }).click();
}

test('public round=2 entry preserves Round 1, survives refresh and exports Round-2 JSON', async ({ page }) => {
  await page.goto('/test?participant=P01');
  await page.getByRole('button', { name: 'Start study' }).click();
  await page.getByRole('button', { name: 'Begin task' }).click();
  await expect(page.getByRole('complementary', { name: 'Study task controls' })).toBeVisible();

  await page.goto('/test?participant=P06&round=2');
  await expect(page.getByRole('heading', { name: 'FridgeMind usability study' })).toBeVisible();
  await expect(page.getByLabel('Participant ID')).toHaveValue('P06');
  await expect(page.getByText('Round 2 retest')).toBeVisible();
  await expect(page.getByText(/Settings|Research fixtures/)).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Participant ID')).toHaveValue('P06');
  await page.getByRole('button', { name: 'Start Round 2' }).click();

  const sessions = await page.evaluate(() => JSON.parse(localStorage.getItem('fridgemind:v0.1:data')!).usabilitySessions);
  expect(sessions.some((session: { participantId?: string; studyVersion?: string }) => session.participantId === 'P01' && session.studyVersion !== 'round-2')).toBe(true);
  expect(sessions.some((session: { participantId?: string; studyVersion?: string; participantEntryPath?: string }) => session.participantId === 'P06' && session.studyVersion === 'round-2' && session.participantEntryPath === '/test?participant=P06&round=2')).toBe(true);

  for (let task = 1; task <= 7; task += 1) {
    await expect(page.getByText(`Round 2 · Task ${task} of 7`).first()).toBeVisible();
    await page.getByRole('button', { name: 'Begin task' }).click();
    await expect(page.getByRole('complementary', { name: 'Study task controls' })).toBeVisible();
    if (task === 1) {
      await page.reload();
      await expect(page.getByRole('complementary', { name: 'Study task controls' })).toBeVisible();
    }
    await page.getByRole('button', { name: 'I’m finished' }).click();
    await expect(page).toHaveURL(/\/test\?participant=P06&round=2$/);
    await expect(page.getByRole('heading', { name: 'Quick task feedback' })).toBeVisible();
    await answerRound2Ratings(page, task === 7);
  }

  await expect(page.getByRole('heading', { name: /completed the FridgeMind retest/ })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export study data' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('FridgeMind_Round2_P06.json');
  const stream = await download.createReadStream();
  let json = '';
  for await (const chunk of stream) json += chunk.toString();
  const payload = JSON.parse(json);
  expect(payload.study).toBe('FridgeMind Round 2 Retest');
  expect(payload.version).toBe('round-2');
  expect(payload.participantId).toBe('P06');
  expect(payload.tasks).toHaveLength(7);
  expect(payload.tasks.every((task: { participantDeclaredCompletion: boolean }) => task.participantDeclaredCompletion)).toBe(true);
  await expect(page.getByText('Results exported')).toBeVisible();
});
