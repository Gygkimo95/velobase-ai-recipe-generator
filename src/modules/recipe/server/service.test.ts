import assert from "node:assert/strict";
import test from "node:test";

void test("recipe schema exports expected ingredient shape", async () => {
  const { ingredientSchema } = await import("./schema");
  const parsed = ingredientSchema.parse({ name: "鸡蛋", quantity: "2", unit: "个" });
  assert.equal(parsed.name, "鸡蛋");
});

void test("demo recipe schema validates nutrition fields", async () => {
  const { nutritionSchema } = await import("./schema");
  const parsed = nutritionSchema.parse({
    calories: 500,
    protein: 20,
    carbs: 60,
    fat: 15,
    healthTips: ["多吃蔬菜"],
  });
  assert.equal(parsed.calories, 500);
  assert.equal(parsed.healthTips.length, 1);
});

void test("generateRecipeInputSchema requires at least one ingredient", async () => {
  const { generateRecipeInputSchema } = await import("./schema");
  assert.throws(() => generateRecipeInputSchema.parse({ ingredientNames: [] }));
  const parsed = generateRecipeInputSchema.parse({ ingredientNames: ["鸡蛋"] });
  assert.deepEqual(parsed.ingredientNames, ["鸡蛋"]);
});
