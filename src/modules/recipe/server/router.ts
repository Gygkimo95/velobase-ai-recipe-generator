import { z } from "zod";
import { createTRPCRouter, protectedProcedure, publicProcedure } from "@/server/api/trpc";
import { isAiConfigured } from "./ai.service";
import {
  addPantryItemInputSchema,
  createShoppingListInputSchema,
  generateRecipeInputSchema,
  parseIngredientsInputSchema,
  rateRecipeInputSchema,
  recognizeIngredientsInputSchema,
  toggleShoppingItemInputSchema,
  updateTasteProfileInputSchema,
} from "./schema";
import {
  addPantryItem,
  createShoppingList,
  generateRecipe,
  generateShoppingListFromRecipe,
  getTasteProfile,
  listPantryItems,
  listRecipes,
  listShoppingLists,
  parseAndAddIngredients,
  rateRecipe,
  recognizeAndAddIngredients,
  removePantryItem,
  toggleShoppingItem,
  upsertTasteProfile,
} from "./service";
import {
  generateRecipeFromIngredients,
  parseIngredientsFromText,
  recognizeIngredientsFromImage,
} from "./ai.service";

export const recipeRouter = createTRPCRouter({
  health: publicProcedure.query(() => ({
    status: "ok" as const,
    module: "recipe",
    aiConfigured: isAiConfigured(),
  })),

  demoParseIngredients: publicProcedure
    .input(parseIngredientsInputSchema)
    .mutation(async ({ input }) => {
      const parsed = await parseIngredientsFromText(input.text);
      return { parsed };
    }),

  demoRecognizeIngredients: publicProcedure
    .input(recognizeIngredientsInputSchema)
    .mutation(async ({ input }) => {
      const parsed = await recognizeIngredientsFromImage(
        input.imageBase64,
        input.mimeType,
      );
      return { parsed };
    }),

  demoGenerateRecipe: publicProcedure
    .input(generateRecipeInputSchema)
    .mutation(async ({ input }) => {
      const recipe = await generateRecipeFromIngredients({
        ingredients: input.ingredientNames,
        dietaryTags: input.preferences?.dietaryTags,
        allergies: input.preferences?.allergies,
        cuisinePrefs: input.preferences?.cuisinePrefs,
        spiceLevel: input.preferences?.spiceLevel,
      });
      return recipe;
    }),

  listPantry: protectedProcedure.query(async ({ ctx }) => {
    return listPantryItems(ctx.session.user.id);
  }),

  addPantryItem: protectedProcedure
    .input(addPantryItemInputSchema)
    .mutation(async ({ ctx, input }) => {
      return addPantryItem(ctx.session.user.id, input);
    }),

  removePantryItem: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      return removePantryItem(ctx.session.user.id, input.id);
    }),

  parseIngredients: protectedProcedure
    .input(parseIngredientsInputSchema)
    .mutation(async ({ ctx, input }) => {
      return parseAndAddIngredients(ctx.session.user.id, input.text);
    }),

  recognizeIngredients: protectedProcedure
    .input(recognizeIngredientsInputSchema)
    .mutation(async ({ ctx, input }) => {
      return recognizeAndAddIngredients(
        ctx.session.user.id,
        input.imageBase64,
        input.mimeType,
      );
    }),

  generateRecipe: protectedProcedure
    .input(generateRecipeInputSchema)
    .mutation(async ({ ctx, input }) => {
      return generateRecipe(ctx.session.user.id, input);
    }),

  listRecipes: protectedProcedure
    .input(
      z
        .object({
          limit: z.number().min(1).max(100).default(20),
          cursor: z.string().cuid().optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      return listRecipes(ctx.session.user.id, input?.limit ?? 20, input?.cursor);
    }),

  rateRecipe: protectedProcedure
    .input(rateRecipeInputSchema)
    .mutation(async ({ ctx, input }) => {
      return rateRecipe(ctx.session.user.id, input);
    }),

  getTasteProfile: protectedProcedure.query(async ({ ctx }) => {
    return getTasteProfile(ctx.session.user.id);
  }),

  updateTasteProfile: protectedProcedure
    .input(updateTasteProfileInputSchema)
    .mutation(async ({ ctx, input }) => {
      return upsertTasteProfile(ctx.session.user.id, input);
    }),

  createShoppingList: protectedProcedure
    .input(createShoppingListInputSchema)
    .mutation(async ({ ctx, input }) => {
      return createShoppingList(ctx.session.user.id, input);
    }),

  generateShoppingList: protectedProcedure
    .input(z.object({ recipeId: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      return generateShoppingListFromRecipe(ctx.session.user.id, input.recipeId);
    }),

  listShoppingLists: protectedProcedure.query(async ({ ctx }) => {
    return listShoppingLists(ctx.session.user.id);
  }),

  toggleShoppingItem: protectedProcedure
    .input(toggleShoppingItemInputSchema)
    .mutation(async ({ ctx, input }) => {
      return toggleShoppingItem(ctx.session.user.id, input.itemId, input.checked);
    }),
});
