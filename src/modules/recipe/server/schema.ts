import { z } from "zod";

export const ingredientSchema = z.object({
  name: z.string().min(1),
  quantity: z.string().optional(),
  unit: z.string().optional(),
  category: z.string().optional(),
});

export const nutritionSchema = z.object({
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  fiber: z.number().optional(),
  sodium: z.number().optional(),
  healthTips: z.array(z.string()).default([]),
});

export const recipeSchema = z.object({
  title: z.string(),
  description: z.string(),
  ingredients: z.array(
    z.object({
      name: z.string(),
      amount: z.string(),
      unit: z.string().optional(),
      inPantry: z.boolean().default(true),
    }),
  ),
  steps: z.array(z.string()),
  nutrition: nutritionSchema,
  missingItems: z.array(
    z.object({
      name: z.string(),
      amount: z.string(),
      unit: z.string().optional(),
    }),
  ),
  prepTime: z.number(),
  cookTime: z.number(),
  servings: z.number(),
  tags: z.array(z.string()).default([]),
});

export const parseIngredientsInputSchema = z.object({
  text: z.string().min(1).max(2000),
});

export const recognizeIngredientsInputSchema = z.object({
  imageBase64: z.string().min(100).max(10_000_000),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
});

export const addPantryItemInputSchema = z.object({
  name: z.string().min(1).max(100),
  quantity: z.string().max(50).optional(),
  unit: z.string().max(20).optional(),
  category: z.string().max(50).optional(),
});

export const generateRecipeInputSchema = z.object({
  ingredientNames: z.array(z.string().min(1)).min(1).max(30),
  preferences: z
    .object({
      dietaryTags: z.array(z.string()).optional(),
      allergies: z.array(z.string()).optional(),
      cuisinePrefs: z.array(z.string()).optional(),
      spiceLevel: z.number().min(1).max(5).optional(),
    })
    .optional(),
});

export const rateRecipeInputSchema = z.object({
  recipeId: z.string().cuid(),
  rating: z.number().min(1).max(5),
});

export const updateTasteProfileInputSchema = z.object({
  dietaryTags: z.array(z.string()).optional(),
  allergies: z.array(z.string()).optional(),
  cuisinePrefs: z.array(z.string()).optional(),
  spiceLevel: z.number().min(1).max(5).optional(),
});

export const createShoppingListInputSchema = z.object({
  recipeId: z.string().cuid().optional(),
  title: z.string().min(1).max(200),
  items: z.array(
    z.object({
      name: z.string().min(1),
      quantity: z.string().optional(),
      unit: z.string().optional(),
    }),
  ).min(1),
});

export const toggleShoppingItemInputSchema = z.object({
  itemId: z.string().cuid(),
  checked: z.boolean(),
});

export type ParsedIngredient = z.infer<typeof ingredientSchema>;
export type GeneratedRecipe = z.infer<typeof recipeSchema>;
