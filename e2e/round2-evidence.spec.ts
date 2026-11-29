import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';

const evidenceRoot = path.resolve('docs/evidence/round-2-iteration');
const shot = (name: string) => path.join(evidenceRoot, name);

async function enterDemo(page: Page) {
  await page.goto('/');
  const demo = page.getByRole('button', { name: 'Explore a separate demo fridge' });
  if (await demo.isVisible()) await demo.click();
}

async function activateNoShoppingTask(page: Page) {
  await page.evaluate(() => {
    const key = 'fridgemind:v0.1:data';
    const data = JSON.parse(localStorage.getItem(key) ?? '{}');
    const now = new Date().toISOString();
    const session = { id: 'evidence-round2', mode: 'participant', studyVersion: 'round-2', appVersion: '0.1.1-round2', participantId: 'EVIDENCE', startedAt: now, currentTaskId: 'task-4', taskRuns: [{ id: 'evidence-task4', taskId: 'task-4', status: 'running', startedAt: now, askPostTaskQuestions: true }], events: [], responses: [], observations: [] };
    data.experienceMode = 'research';
    data.currentUsabilitySessionId = session.id;
    data.participantStudySessionId = session.id;
    data.usabilitySessions = [...(data.usabilitySessions ?? []), session];
    localStorage.setItem(key, JSON.stringify(data));
  });
}

test('capture matching Round-2 states after the targeted iteration', async ({ page }) => {
  test.setTimeout(60_000);
  await enterDemo(page);

  await page.goto('/fridge/add');
  await page.getByRole('button', { name: /Quick add foods/ }).click();
  await page.screenshot({ path: shot('round2_food_input_after.png'), fullPage: true });
  await page.getByLabel('Food names').fill('chicken 500g, pasta 1 pack, spinach 200g, mushrooms 250g');
  await page.getByRole('button', { name: 'Review foods' }).click();
  await expect(page.getByText('4 foods detected')).toBeVisible();
  await page.screenshot({ path: shot('round2_food_review_after.png'), fullPage: true });
  await page.getByRole('button', { name: 'Add 4 foods' }).click();
  await expect(page.getByText('4 foods added to your fridge')).toBeVisible();
  await page.screenshot({ path: shot('round2_food_save_after.png'), fullPage: true });

  await activateNoShoppingTask(page);
  await page.goto('/recipes');
  await expect(page.getByRole('heading', { name: 'Ready now', exact: true })).toBeVisible();
  await page.screenshot({ path: shot('round2_recipe_hierarchy_after.png'), fullPage: true });
  await page.goto('/recipes/recipe-vegetable-soup');
  await page.getByRole('button', { name: 'Start cooking' }).click();
  await expect(page.getByRole('dialog')).toContainText('This recipe is missing');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.screenshot({ path: shot('round2_missing_items_warning_after.png'), fullPage: true });

  await page.goto('/recipes/recipe-mushroom-pasta/cook?servings=2');
  await page.screenshot({ path: shot('round2_cooking_navigation_after.png'), fullPage: true });
  await page.getByRole('button', { name: 'Review and finish cooking' }).click();
  await page.getByRole('button', { name: 'Continue to leftovers' }).click();
  await page.screenshot({ path: shot('round2_leftover_state_after.png'), fullPage: true });
  await page.getByRole('button', { name: 'Finish cooking & update fridge' }).click();
  await expect(page.getByRole('heading', { name: 'Fridge updated' })).toBeVisible();
  await page.screenshot({ path: shot('round2_cooking_completion_after.png'), fullPage: true });

  await page.goto('/settings/research/retest');
  await page.screenshot({ path: shot('round2_research_route_after.png'), fullPage: true });
});
