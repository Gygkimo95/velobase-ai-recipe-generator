import { generateObject } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { z } from "zod";
import { env } from "@/env";
import { createLogger } from "@/lib/logger";
import {
  ingredientSchema,
  recipeSchema,
  type GeneratedRecipe,
  type ParsedIngredient,
} from "./schema";

const logger = createLogger("recipe-ai-service");

const DEMO_INGREDIENTS: ParsedIngredient[] = [
  { name: "鸡蛋", quantity: "3", unit: "个", category: "蛋白质" },
  { name: "番茄", quantity: "2", unit: "个", category: "蔬菜" },
  { name: "洋葱", quantity: "1", unit: "个", category: "蔬菜" },
  { name: "大米", quantity: "200", unit: "克", category: "主食" },
];

const DEMO_RECIPE: GeneratedRecipe = {
  title: "番茄洋葱蛋炒饭",
  description: "利用现有食材快速制作的家常炒饭，营养均衡、口感丰富。",
  ingredients: [
    { name: "大米", amount: "200", unit: "克", inPantry: true },
    { name: "鸡蛋", amount: "3", unit: "个", inPantry: true },
    { name: "番茄", amount: "2", unit: "个", inPantry: true },
    { name: "洋葱", amount: "1", unit: "个", inPantry: true },
    { name: "食用油", amount: "2", unit: "汤匙", inPantry: false },
    { name: "盐", amount: "1", unit: "茶匙", inPantry: false },
  ],
  steps: [
    "将米饭提前煮好并放凉，鸡蛋打散，番茄和洋葱切丁。",
    "热锅倒油，先炒散鸡蛋至半熟盛出。",
    "同一锅中炒香洋葱，加入番茄丁炒出汁水。",
    "倒入米饭翻炒均匀，加入鸡蛋和盐调味。",
    "大火快炒 2 分钟至粒粒分明，出锅装盘。",
  ],
  nutrition: {
    calories: 520,
    protein: 18,
    carbs: 72,
    fat: 16,
    fiber: 4,
    sodium: 680,
    healthTips: [
      "搭配一份绿叶蔬菜沙拉可增加膳食纤维摄入。",
      "如需控钠，可将盐替换为低钠酱油并减少用量。",
    ],
  },
  missingItems: [
    { name: "食用油", amount: "2", unit: "汤匙" },
    { name: "盐", amount: "1", unit: "茶匙" },
  ],
  prepTime: 15,
  cookTime: 15,
  servings: 2,
  tags: ["家常", "快手", "中式"],
};

function getOpenRouter() {
  if (!env.OPENROUTER_API_KEY && !env.OPENAI_API_KEY) {
    return null;
  }

  return createOpenRouter({
    apiKey: env.OPENROUTER_API_KEY ?? env.OPENAI_API_KEY ?? "",
    ...(env.OPENAI_BASE_URL && !env.OPENROUTER_API_KEY
      ? { baseURL: env.OPENAI_BASE_URL }
      : {}),
  });
}

function getTextModel() {
  const openrouter = getOpenRouter();
  if (!openrouter) return null;
  return openrouter("openai/gpt-4o-mini");
}

function getVisionModel() {
  const openrouter = getOpenRouter();
  if (!openrouter) return null;
  return openrouter("openai/gpt-4o-mini");
}

export function isAiConfigured(): boolean {
  return Boolean(env.OPENROUTER_API_KEY || env.OPENAI_API_KEY);
}

export async function parseIngredientsFromText(text: string): Promise<ParsedIngredient[]> {
  const model = getTextModel();
  if (!model) {
    logger.info("AI not configured, returning demo ingredients for text parse");
    return DEMO_INGREDIENTS;
  }

  const { object } = await generateObject({
    model,
    schema: z.object({
      ingredients: z.array(ingredientSchema),
    }),
    system:
      "你是食材识别助手。从用户输入中提取食材清单，输出结构化 JSON。只识别食材，不要生成菜谱。",
    prompt: text,
  });

  return object.ingredients;
}

export async function recognizeIngredientsFromImage(
  imageBase64: string,
  mimeType: string,
): Promise<ParsedIngredient[]> {
  const model = getVisionModel();
  if (!model) {
    logger.info("AI not configured, returning demo ingredients for image recognition");
    return DEMO_INGREDIENTS;
  }

  const { object } = await generateObject({
    model,
    schema: z.object({
      ingredients: z.array(ingredientSchema),
    }),
    system:
      "你是食材视觉识别助手。分析图片中的食材，识别名称、估计数量和单位。只输出可见食材。",
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: "请识别图片中的所有食材。" },
          {
            type: "image",
            image: `data:${mimeType};base64,${imageBase64}`,
          },
        ],
      },
    ],
  });

  return object.ingredients;
}

export async function generateRecipeFromIngredients(input: {
  ingredients: string[];
  dietaryTags?: string[];
  allergies?: string[];
  cuisinePrefs?: string[];
  spiceLevel?: number;
  learnedPrefs?: Record<string, unknown>;
}): Promise<GeneratedRecipe> {
  const model = getTextModel();
  if (!model) {
    logger.info("AI not configured, returning demo recipe");
    return DEMO_RECIPE;
  }

  const preferenceLines = [
    input.dietaryTags?.length ? `饮食标签: ${input.dietaryTags.join("、")}` : null,
    input.allergies?.length ? `过敏源: ${input.allergies.join("、")}` : null,
    input.cuisinePrefs?.length ? `偏好菜系: ${input.cuisinePrefs.join("、")}` : null,
    input.spiceLevel ? `辣度偏好: ${input.spiceLevel}/5` : null,
    input.learnedPrefs ? `历史偏好: ${JSON.stringify(input.learnedPrefs)}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const { object } = await generateObject({
    model,
    schema: recipeSchema,
    system: `你是专业营养师兼厨师。根据用户现有食材生成一道完整菜谱。
要求：
1. 优先使用现有食材，缺少的常用调料可列入 missingItems
2. 提供准确的营养成分估算（每份）
3. 给出 2-3 条健康饮食建议
4. 步骤清晰可操作
5. 考虑用户的饮食限制和口味偏好`,
    prompt: `现有食材: ${input.ingredients.join("、")}
${preferenceLines || "无特殊偏好"}`,
  });

  return object;
}
