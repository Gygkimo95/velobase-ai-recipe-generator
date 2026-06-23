# Recipe Module (VeloChef)

AI-driven recipe recommendation: pantry management, recipe generation, nutrition analysis, shopping lists, and taste preference learning.

## Routes

- `/kitchen` — Main product interaction page

## tRPC Procedures

- `recipe.health` — Module health check
- `recipe.demoParseIngredients` — Public demo: parse text to ingredients
- `recipe.demoRecognizeIngredients` — Public demo: recognize ingredients from photo
- `recipe.demoGenerateRecipe` — Public demo: generate recipe without persistence
- `recipe.listPantry` / `addPantryItem` / `removePantryItem` — Pantry CRUD
- `recipe.parseIngredients` / `recognizeIngredients` — AI ingredient recognition (authenticated)
- `recipe.generateRecipe` — AI recipe generation with taste profile
- `recipe.rateRecipe` — Rate recipe and update taste learning
- `recipe.generateShoppingList` — Create shopping list from missing ingredients

## Environment

Requires at least one of:

- `OPENROUTER_API_KEY` (recommended)
- `OPENAI_API_KEY`

Without AI keys, demo mode returns sample data so the UI remains functional.
