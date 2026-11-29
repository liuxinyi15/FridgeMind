import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createSeedData } from '../data/seed';
import { saveAppData } from '../data/repositories';
import { AppStateProvider } from '../state/AppState';
import { RecipesPage } from './RecipesPage';
import { RecipeDetailPage } from './RecipeDetailPage';
import { CookingPage } from './CookingPage';

function round2Task4Data() {
  const data = createSeedData();
  data.profile.onboardingComplete = true;
  data.experienceMode = 'research';
  data.currentUsabilitySessionId = 'r2';
  data.participantStudySessionId = 'r2';
  data.usabilitySessions = [{
    id: 'r2', mode: 'participant', studyVersion: 'round-2', participantId: 'R2-P01', startedAt: new Date().toISOString(), currentTaskId: 'task-4',
    taskRuns: [{ id: 'run-4', taskId: 'task-4', status: 'running', startedAt: new Date().toISOString(), askPostTaskQuestions: true }], events: [], responses: [], observations: [],
  }];
  const mushrooms = data.inventory.find((food) => food.canonicalName === 'mushroom')!;
  mushrooms.batches[0].physicalStock = 250;
  const cream = data.inventory.find((food) => food.canonicalName === 'cream')!;
  cream.batches[0] = { ...cream.batches[0], physicalStock: 200, quantityMode: 'exact', confidence: 'confirmed' };
  return data;
}

beforeEach(() => localStorage.clear());

describe('Round-2 no-shopping decision', () => {
  it('places READY recipes before reduced-prominence purchase options', () => {
    saveAppData(round2Task4Data());
    render(<MemoryRouter><AppStateProvider><RecipesPage /></AppStateProvider></MemoryRouter>);
    const ready = screen.getByRole('region', { name: /Ready now/ });
    const shopping = screen.getByRole('region', { name: 'If you are willing to shop' });
    expect(within(ready).getAllByText(/Ready now · No shopping needed/).length).toBeGreaterThan(0);
    expect(shopping).toHaveClass('recipe-section-subdued');
    expect(ready.compareDocumentPosition(shopping) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('warns before a missing-items recipe contradicts the context', async () => {
    saveAppData(round2Task4Data());
    render(<MemoryRouter initialEntries={['/recipes/recipe-vegetable-soup']}><AppStateProvider><Routes><Route path="/recipes/:recipeId" element={<RecipeDetailPage />} /><Route path="/recipes" element={<RecipesPage />} /></Routes></AppStateProvider></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Start cooking' }));
    expect(screen.getByRole('dialog')).toHaveTextContent(/missing \d+ ingredients?/i);
    expect(screen.getByRole('button', { name: 'Choose a ready recipe' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Continue anyway' })).toBeVisible();
  });
});

describe('Round-2 cooking recovery and completion', () => {
  it('preserves corrections across Back/Edit and shows the inventory outcome', async () => {
    const data = createSeedData(); data.profile.onboardingComplete = true; saveAppData(data);
    render(<MemoryRouter initialEntries={['/recipes/recipe-mushroom-pasta/cook?servings=2']}><AppStateProvider><Routes><Route path="/recipes/:recipeId/cook" element={<CookingPage />} /><Route path="/" element={<div>Today</div>} /><Route path="/fridge" element={<div>Fridge</div>} /><Route path="/recipes/:recipeId" element={<div>Recipe</div>} /></Routes></AppStateProvider></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Review and finish cooking' }));
    await userEvent.click(screen.getByRole('button', { name: 'Edit ingredient use' }));
    await userEvent.selectOptions(screen.getByLabelText('Usage for Pasta'), '0.5');
    await userEvent.click(screen.getByRole('button', { name: 'Back to completion check' }));
    await userEvent.click(screen.getByRole('button', { name: 'Edit ingredient use' }));
    expect(screen.getByLabelText('Usage for Pasta')).toHaveValue('0.5');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes and continue' }));
    await userEvent.click(screen.getByRole('button', { name: 'Finish cooking & update fridge' }));
    expect(screen.getByRole('heading', { name: 'Fridge updated' })).toBeVisible();
    expect(screen.getByText('Consumed ingredients')).toBeVisible();
    expect(screen.getByText('1 portion')).toBeVisible();
  });
});
