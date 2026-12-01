// Crafting recipes, shared by the player rules and the HUD: one source of
// truth for costs, keys and hints, so the screen never promises a recipe the
// rules cannot build.
import { RECIPES } from './config.js';

export const RECIPE_LIST = ['campfire', 'spear', 'meal'];

export function recipeCostText(kind) {
  const recipe = RECIPES[kind];
  const parts = [];
  if (recipe.wood) parts.push(`${recipe.wood} Wood`);
  if (recipe.stone) parts.push(`${recipe.stone} Stone`);
  if (recipe.fiber) parts.push(`${recipe.fiber} Fiber`);
  if (recipe.berry) parts.push(`${recipe.berry} Berries`);
  return parts.join(' + ');
}

export function recipeAffordable(kind, inv) {
  const recipe = RECIPES[kind];
  return Object.entries(recipe).every(([key, cost]) => {
    if (key === 'label' || key === 'key' || key === 'hint') return true;
    return (inv[key] ?? 0) >= cost;
  });
}

export function recipeLabel(kind) { return RECIPES[kind].label; }
export function recipeKey(kind) { return RECIPES[kind].key; }
export function recipeHint(kind) { return RECIPES[kind].hint; }
