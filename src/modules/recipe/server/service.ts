import { TRPCError } from "@trpc/server";
import { db } from "@/server/db";
import { createLogger } from "@/lib/logger";
import {
  generateRecipeFromIngredients,
  parseIngredientsFromText,
  recognizeIngredientsFromImage,
} from "./ai.service";

const logger = createLogger("recipe-service");

type AddPantryItemInput = {
  name: string;
  quantity?: string;
  unit?: string;
  category?: string;
};

type GenerateRecipeInput = {
  ingredientNames: string[];
  preferences?: {
    dietaryTags?: string[];
    allergies?: string[];
    cuisinePrefs?: string[];
    spiceLevel?: number;
  };
};

type RateRecipeInput = {
  recipeId: string;
  rating: number;
};

type UpdateTasteProfileInput = {
  dietaryTags?: string[];
  allergies?: string[];
  cuisinePrefs?: string[];
  spiceLevel?: number;
};

type CreateShoppingListInput = {
  recipeId?: string;
  title: string;
  items: Array<{ name: string; quantity?: string; unit?: string }>;
};

export async function listPantryItems(userId: string) {
  return db.pantryItem.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function addPantryItem(
  userId: string,
  input: AddPantryItemInput,
  source: "MANUAL" | "PHOTO" | "TEXT" = "MANUAL",
) {
  const item = await db.pantryItem.create({
    data: {
      userId,
      name: input.name,
      quantity: input.quantity,
      unit: input.unit,
      category: input.category,
      source,
    },
  });

  logger.info({ userId, itemId: item.id }, "Pantry item added");
  return item;
}

export async function removePantryItem(userId: string, itemId: string) {
  const item = await db.pantryItem.findFirst({
    where: { id: itemId, userId },
  });

  if (!item) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Pantry item not found" });
  }

  await db.pantryItem.delete({ where: { id: itemId } });
  return { success: true };
}

export async function parseAndAddIngredients(userId: string, text: string) {
  const parsed = await parseIngredientsFromText(text);
  const items = await Promise.all(
    parsed.map((ingredient) =>
      addPantryItem(
        userId,
        {
          name: ingredient.name,
          quantity: ingredient.quantity,
          unit: ingredient.unit,
          category: ingredient.category,
        },
        "TEXT",
      ),
    ),
  );

  return { items, parsed };
}

export async function recognizeAndAddIngredients(
  userId: string,
  imageBase64: string,
  mimeType: string,
) {
  const parsed = await recognizeIngredientsFromImage(imageBase64, mimeType);
  const items = await Promise.all(
    parsed.map((ingredient) =>
      addPantryItem(
        userId,
        {
          name: ingredient.name,
          quantity: ingredient.quantity,
          unit: ingredient.unit,
          category: ingredient.category,
        },
        "PHOTO",
      ),
    ),
  );

  return { items, parsed };
}

export async function getTasteProfile(userId: string) {
  return db.userTasteProfile.findUnique({ where: { userId } });
}

export async function upsertTasteProfile(userId: string, input: UpdateTasteProfileInput) {
  return db.userTasteProfile.upsert({
    where: { userId },
    create: {
      userId,
      dietaryTags: input.dietaryTags ?? [],
      allergies: input.allergies ?? [],
      cuisinePrefs: input.cuisinePrefs ?? [],
      spiceLevel: input.spiceLevel ?? 3,
    },
    update: {
      ...(input.dietaryTags !== undefined ? { dietaryTags: input.dietaryTags } : {}),
      ...(input.allergies !== undefined ? { allergies: input.allergies } : {}),
      ...(input.cuisinePrefs !== undefined ? { cuisinePrefs: input.cuisinePrefs } : {}),
      ...(input.spiceLevel !== undefined ? { spiceLevel: input.spiceLevel } : {}),
    },
  });
}

export async function generateRecipe(userId: string, input: GenerateRecipeInput) {
  const tasteProfile = await getTasteProfile(userId);

  const recipe = await generateRecipeFromIngredients({
    ingredients: input.ingredientNames,
    dietaryTags: input.preferences?.dietaryTags ?? tasteProfile?.dietaryTags,
    allergies: input.preferences?.allergies ?? tasteProfile?.allergies,
    cuisinePrefs: input.preferences?.cuisinePrefs ?? tasteProfile?.cuisinePrefs,
    spiceLevel: input.preferences?.spiceLevel ?? tasteProfile?.spiceLevel,
    learnedPrefs: (tasteProfile?.learnedPrefs as Record<string, unknown> | null) ?? undefined,
  });

  const saved = await db.recipeRecord.create({
    data: {
      userId,
      title: recipe.title,
      description: recipe.description,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
      nutrition: recipe.nutrition,
      missingItems: recipe.missingItems,
      prepTime: recipe.prepTime,
      cookTime: recipe.cookTime,
      servings: recipe.servings,
      tags: recipe.tags,
    },
  });

  logger.info({ userId, recipeId: saved.id }, "Recipe generated");
  return { ...recipe, id: saved.id };
}

export async function listRecipes(userId: string, limit = 20, cursor?: string) {
  const items = await db.recipeRecord.findMany({
    where: { userId },
    take: limit + 1,
    cursor: cursor ? { id: cursor } : undefined,
    orderBy: { createdAt: "desc" },
  });

  let nextCursor: string | null = null;
  if (items.length > limit) {
    const next = items.pop();
    nextCursor = next?.id ?? null;
  }

  return { items, nextCursor };
}

export async function rateRecipe(userId: string, input: RateRecipeInput) {
  const recipe = await db.recipeRecord.findFirst({
    where: { id: input.recipeId, userId },
  });

  if (!recipe) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Recipe not found" });
  }

  await db.recipeRecord.update({
    where: { id: input.recipeId },
    data: { rating: input.rating },
  });

  const profile = await getTasteProfile(userId);
  const learnedPrefs = (profile?.learnedPrefs as Record<string, unknown> | null) ?? {};
  const tagScores = (learnedPrefs.tagScores as Record<string, number> | undefined) ?? {};

  for (const tag of recipe.tags) {
    tagScores[tag] = (tagScores[tag] ?? 0) + input.rating;
  }

  await upsertTasteProfile(userId, {
    dietaryTags: profile?.dietaryTags,
    allergies: profile?.allergies,
    cuisinePrefs: profile?.cuisinePrefs,
    spiceLevel: profile?.spiceLevel,
  });

  await db.userTasteProfile.upsert({
    where: { userId },
    create: {
      userId,
      learnedPrefs: { tagScores, lastRating: input.rating },
    },
    update: {
      learnedPrefs: { tagScores, lastRating: input.rating },
    },
  });

  return { success: true };
}

export async function createShoppingList(userId: string, input: CreateShoppingListInput) {
  const list = await db.shoppingList.create({
    data: {
      userId,
      recipeId: input.recipeId,
      title: input.title,
      items: {
        create: input.items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          affiliateUrl: buildAffiliateUrl(item.name),
        })),
      },
    },
    include: { items: true },
  });

  logger.info({ userId, listId: list.id }, "Shopping list created");
  return list;
}

export async function listShoppingLists(userId: string) {
  return db.shoppingList.findMany({
    where: { userId, status: "ACTIVE" },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function toggleShoppingItem(
  userId: string,
  itemId: string,
  checked: boolean,
) {
  const item = await db.shoppingListItem.findFirst({
    where: { id: itemId, shoppingList: { userId } },
  });

  if (!item) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Shopping item not found" });
  }

  return db.shoppingListItem.update({
    where: { id: itemId },
    data: { checked },
  });
}

export async function generateShoppingListFromRecipe(userId: string, recipeId: string) {
  const recipe = await db.recipeRecord.findFirst({
    where: { id: recipeId, userId },
  });

  if (!recipe) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Recipe not found" });
  }

  const missingItems = (recipe.missingItems as Array<{
    name: string;
    amount?: string;
    unit?: string;
  }> | null) ?? [];

  if (missingItems.length === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "No missing items for this recipe",
    });
  }

  return createShoppingList(userId, {
    recipeId,
    title: `${recipe.title} - 购物清单`,
    items: missingItems.map((item) => ({
      name: item.name,
      quantity: item.amount,
      unit: item.unit,
    })),
  });
}

function buildAffiliateUrl(ingredientName: string): string {
  const query = encodeURIComponent(ingredientName);
  return `https://search.jd.com/Search?keyword=${query}&utm_source=velochef`;
}
