import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { scaleIngredients } from '../domain/inventory';
import { useAppState } from '../state/AppState';
import { Icon } from '../components/Icon';

const options = [
  { value: 1, label: 'As planned' },
  { value: 0.5, label: 'Used less' },
  { value: 1.25, label: 'Used more' },
  { value: 0, label: 'Didn’t use / substituted' },
];

type Stage = 'steps' | 'done' | 'corrections' | 'leftovers' | 'outcome';

export function CookingPage() {
  const { recipeId } = useParams();
  const [params] = useSearchParams();
  const { data, actions } = useAppState();
  const navigate = useNavigate();
  const recipe = data.recipes.find((item) => item.id === recipeId);
  const servings = Math.min(4, Math.max(1, Number(params.get('servings')) || data.profile.routine.typicalServings));
  const [stage, setStage] = useState<Stage>('steps');
  const [factors, setFactors] = useState<Record<string, number>>({});
  const [eatNow, setEatNow] = useState(servings > 1 ? 1 : servings);
  const [savedLeftovers, setSavedLeftovers] = useState(0);
  if (!recipe) return <Navigate to="/recipes" replace />;
  const ingredients = scaleIngredients(recipe, servings);
  const complete = (saveRest: boolean) => {
    const leftovers = saveRest ? Math.max(0, servings - eatNow) : 0;
    actions.completeCooking(recipe, servings, factors, saveRest ? eatNow : servings);
    setSavedLeftovers(leftovers);
    setStage('outcome');
  };
  const continueAfterReview = () => servings > 1 ? setStage('leftovers') : complete(false);

  if (stage === 'steps') return <div className="page-stack narrow-page cooking-page"><section className="cooking-title"><span className="overline">Cooking · {servings} {servings === 1 ? 'portion' : 'portions'}</span><h1>{recipe.name}</h1><p>{servings === 2 ? 'One now + one for later, if you want.' : 'Take it one step at a time.'}</p><div className="button-row cooking-edit-actions"><button className="button secondary" onClick={() => navigate(`/recipes/${recipe.id}`)}>Back to recipe</button><button className="button ghost" onClick={() => navigate(`/recipes/${recipe.id}`)}>Edit portions or ingredients</button></div></section><section className="steps-card"><h2>Ingredients</h2><ul className="plain-list">{ingredients.map((item) => <li key={item.id}><span>{item.name}</span><strong>{item.quantity}{item.unit}</strong></li>)}</ul><h2>Method</h2><ol className="method-list">{recipe.steps.map((step) => <li key={step}>{step}</li>)}</ol><details className="explanation"><summary>Food safety note</summary><p>Always follow relevant product safety and cooking instructions.</p></details></section><button className="button primary full" onClick={() => { actions.markCookingReview(); setStage('done'); }}>Review and finish cooking</button></div>;

  if (stage === 'done') return <div className="page-stack narrow-page completion-page"><section className="completion-hero"><div className="completion-icon"><Icon name="check" size={30} /></div><span className="overline">Quick check</span><h1>Dinner done?</h1><p>Review any changes before FridgeMind updates your fridge.</p></section><div className="completion-actions"><button className="button primary full" onClick={continueAfterReview}>{servings > 1 ? 'Continue to leftovers' : 'Finish cooking & update fridge'}</button><button className="button secondary full" onClick={() => { actions.logUsabilityEvent('recipe_correction_opened'); setStage('corrections'); }}>Edit ingredient use</button><button className="button ghost full" onClick={() => setStage('steps')}>Back to cooking steps</button></div></div>;

  if (stage === 'corrections') return <div className="page-stack narrow-page"><section><span className="overline">Lightweight correction</span><h1>What changed?</h1><p>Only adjust ingredients you used differently. Your entries stay here if you go back.</p></section><section className="confirmation-list">{ingredients.map((ingredient) => <article key={ingredient.id}><div><strong>{ingredient.name}</strong><span>Planned: {ingredient.quantity}{ingredient.unit}</span></div><select aria-label={`Usage for ${ingredient.name}`} value={factors[ingredient.id] ?? 1} onChange={(event) => setFactors({ ...factors, [ingredient.id]: Number(event.target.value) })}>{options.map((option) => <option key={option.label} value={option.value}>{option.label}</option>)}</select></article>)}</section><details className="concept-card"><summary>Used a substitute?</summary><p>Choose “Didn’t use / substituted”. FridgeMind will not invent an amount for the replacement.</p></details><div className="completion-actions"><button className="button primary full" onClick={continueAfterReview}>Save changes and continue</button><button className="button secondary full" onClick={() => setStage('done')}>Back to completion check</button></div></div>;

  if (stage === 'leftovers') return <div className="page-stack narrow-page leftover-page"><section><span className="overline">Leftovers</span><h1>Save the rest?</h1><p>{servings} portions cooked. Tell us what you’re eating now.</p></section><section className="leftover-choice"><div><strong>Eat now</strong><span>The rest becomes a clearly labelled leftover in your fridge.</span></div><div className="stepper"><button aria-label="Eat one fewer portion now" onClick={() => setEatNow(Math.max(1, eatNow - 1))} disabled={eatNow === 1}><Icon name="minus" size={18} /></button><output>{eatNow}</output><button aria-label="Eat one more portion now" onClick={() => setEatNow(Math.min(servings, eatNow + 1))} disabled={eatNow === servings}><Icon name="plus" size={18} /></button></div></section>{servings - eatNow > 0 && <div className="leftover-preview"><Icon name="servings" size={24} /><div><strong>Leftover · {servings - eatNow} {servings - eatNow === 1 ? 'portion' : 'portions'}</strong><span>{recipe.name} · Stored today · No meal assigned</span></div></div>}<div className="completion-actions"><button className="button primary full" onClick={() => complete(true)} disabled={servings - eatNow === 0}>Finish cooking & update fridge</button><button className="button secondary full" onClick={() => complete(false)}>Finish with no leftovers</button><button className="button ghost full" onClick={() => setStage('corrections')}>Back to ingredient confirmation</button></div></div>;

  return <div className="page-stack narrow-page completion-page"><section className="completion-hero"><div className="completion-icon"><Icon name="check" size={30} /></div><span className="overline">Cooking completed</span><h1>Fridge updated</h1><p>Ingredient amounts were updated from this cooking session.</p></section><section className="decision-card"><h2>Outcome</h2><ul className="plain-list"><li><span>Consumed ingredients</span><strong>{ingredients.filter((item) => (factors[item.id] ?? 1) > 0).length} updated</strong></li><li><span>Saved leftovers</span><strong>{savedLeftovers ? `${savedLeftovers} ${savedLeftovers === 1 ? 'portion' : 'portions'}` : 'None'}</strong></li><li><span>Remaining food</span><strong>Visible in My Fridge</strong></li></ul></section><div className="completion-actions"><button className="button primary full" onClick={() => navigate('/', { state: { cooked: recipe.name } })}>Return to Today</button><button className="button secondary full" onClick={() => navigate('/fridge')}>View updated fridge</button></div></div>;
}
