"use client";

import { useCallback, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import {
  Camera,
  ChefHat,
  Loader2,
  Plus,
  ShoppingCart,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { Background } from "@/components/layout/background";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/components/auth/store/auth-store";
import { api } from "@/trpc/react";
import { cn } from "@/lib/utils";
import type { GeneratedRecipe } from "../server/schema";
import { TastePreferencesPanel } from "./taste-preferences-panel";

type PantryItemView = {
  id: string;
  name: string;
  quantity?: string | null;
  unit?: string | null;
};

export function KitchenPage() {
  const t = useTranslations("recipe");
  const { data: session } = useSession();
  const { setLoginModalOpen } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [textInput, setTextInput] = useState("");
  const [demoPantry, setDemoPantry] = useState<PantryItemView[]>([]);
  const [recipe, setRecipe] = useState<(GeneratedRecipe & { id?: string }) | null>(null);
  const [rating, setRating] = useState(0);

  const isLoggedIn = Boolean(session?.user);

  const { data: pantryItems = [], refetch: refetchPantry } = api.recipe.listPantry.useQuery(
    undefined,
    { enabled: isLoggedIn },
  );

  const { data: shoppingLists = [], refetch: refetchLists } =
    api.recipe.listShoppingLists.useQuery(undefined, { enabled: isLoggedIn });

  const parseMutation = api.recipe.parseIngredients.useMutation({
    onSuccess: () => {
      toast.success(t("pantry.added"));
      void refetchPantry();
      setTextInput("");
    },
    onError: (err) => toast.error(err.message),
  });

  const demoParseMutation = api.recipe.demoParseIngredients.useMutation({
    onSuccess: (data) => {
      const newItems = data.parsed.map((item, index) => ({
        id: `demo-${Date.now()}-${index}`,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
      }));
      setDemoPantry((prev) => [...prev, ...newItems]);
      toast.success(t("pantry.added"));
      setTextInput("");
    },
    onError: (err) => toast.error(err.message),
  });

  const recognizeMutation = api.recipe.recognizeIngredients.useMutation({
    onSuccess: () => {
      toast.success(t("pantry.recognized"));
      void refetchPantry();
    },
    onError: (err) => toast.error(err.message),
  });

  const demoRecognizeMutation = api.recipe.demoRecognizeIngredients.useMutation({
    onSuccess: (data) => {
      const newItems = data.parsed.map((item, index) => ({
        id: `demo-${Date.now()}-${index}`,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
      }));
      setDemoPantry((prev) => [...prev, ...newItems]);
      toast.success(t("pantry.recognized"));
    },
    onError: (err) => toast.error(err.message),
  });

  const generateMutation = api.recipe.generateRecipe.useMutation({
    onSuccess: (data) => {
      setRecipe(data);
      setRating(0);
      toast.success(t("recipe.generated"));
    },
    onError: (err) => toast.error(err.message),
  });

  const demoGenerateMutation = api.recipe.demoGenerateRecipe.useMutation({
    onSuccess: (data) => {
      setRecipe(data);
      setRating(0);
      toast.success(t("recipe.generated"));
    },
    onError: (err) => toast.error(err.message),
  });

  const removeMutation = api.recipe.removePantryItem.useMutation({
    onSuccess: () => void refetchPantry(),
  });

  const generateListMutation = api.recipe.generateShoppingList.useMutation({
    onSuccess: () => {
      toast.success(t("shopping.created"));
      void refetchLists();
    },
    onError: (err) => toast.error(err.message),
  });

  const rateMutation = api.recipe.rateRecipe.useMutation({
    onSuccess: () => toast.success(t("recipe.rated")),
  });

  const toggleItemMutation = api.recipe.toggleShoppingItem.useMutation({
    onSuccess: () => void refetchLists(),
  });

  const displayPantry: PantryItemView[] = isLoggedIn
    ? pantryItems.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
      }))
    : demoPantry;

  const isLoading =
    parseMutation.isPending ||
    demoParseMutation.isPending ||
    recognizeMutation.isPending ||
    demoRecognizeMutation.isPending ||
    generateMutation.isPending ||
    demoGenerateMutation.isPending;

  const handleParseText = () => {
    if (!textInput.trim()) return;
    if (isLoggedIn) {
      parseMutation.mutate({ text: textInput });
    } else {
      demoParseMutation.mutate({ text: textInput });
    }
  };

  const handleImageUpload = useCallback(
    async (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(",")[1];
        if (!base64) return;

        const mimeType = file.type as "image/jpeg" | "image/png" | "image/webp";
        if (isLoggedIn) {
          recognizeMutation.mutate({ imageBase64: base64, mimeType });
        } else {
          demoRecognizeMutation.mutate({ imageBase64: base64, mimeType });
        }
      };
      reader.readAsDataURL(file);
    },
    [isLoggedIn, recognizeMutation, demoRecognizeMutation],
  );

  const handleGenerateRecipe = () => {
    const names = displayPantry.map((item) => item.name);
    if (names.length === 0) {
      toast.error(t("pantry.empty"));
      return;
    }

    if (isLoggedIn) {
      generateMutation.mutate({ ingredientNames: names });
    } else {
      demoGenerateMutation.mutate({ ingredientNames: names });
    }
  };

  const handleRemoveItem = (id: string) => {
    if (isLoggedIn) {
      removeMutation.mutate({ id });
    } else {
      setDemoPantry((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleRate = (value: number) => {
    setRating(value);
    if (isLoggedIn && recipe?.id) {
      rateMutation.mutate({ recipeId: recipe.id, rating: value });
    }
  };

  const handleCreateShoppingList = () => {
    if (!isLoggedIn) {
      setLoginModalOpen(true, undefined, "header");
      return;
    }
    if (!recipe?.id) return;
    generateListMutation.mutate({ recipeId: recipe.id });
  };

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <Background />
      <Header />

      <main className="relative z-10 max-w-6xl mx-auto px-4 pt-28 pb-16">
        <div className="text-center mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 text-orange-500 text-sm">
            <ChefHat className="w-4 h-4" />
            {t("title")}
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight">
            {t("headline")}
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">{t("subtitle")}</p>
          {!isLoggedIn && (
            <p className="text-sm text-orange-500/80">{t("demoHint")}</p>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Plus className="w-5 h-5 text-green-500" />
                {t("pantry.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs defaultValue="text">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="text">{t("pantry.textTab")}</TabsTrigger>
                  <TabsTrigger value="photo">{t("pantry.photoTab")}</TabsTrigger>
                </TabsList>
                <TabsContent value="text" className="space-y-3 mt-4">
                  <Textarea
                    placeholder={t("pantry.textPlaceholder")}
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    rows={3}
                  />
                  <Button onClick={handleParseText} disabled={isLoading} className="w-full">
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Sparkles className="w-4 h-4 mr-2" />
                    )}
                    {t("pantry.parseButton")}
                  </Button>
                </TabsContent>
                <TabsContent value="photo" className="space-y-3 mt-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleImageUpload(file);
                    }}
                  />
                  <Button
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                    className="w-full h-32 border-dashed flex flex-col gap-2"
                  >
                    <Camera className="w-8 h-8 text-muted-foreground" />
                    {t("pantry.photoButton")}
                  </Button>
                </TabsContent>
              </Tabs>

              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{t("pantry.current")}</p>
                {displayPantry.length === 0 ? (
                  <p className="text-sm text-muted-foreground/60 py-4 text-center border border-dashed rounded-lg">
                    {t("pantry.emptyHint")}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {displayPantry.map((item) => (
                      <Badge
                        key={item.id}
                        variant="secondary"
                        className="pl-3 pr-1 py-1.5 gap-1 text-sm"
                      >
                        {item.name}
                        {item.quantity && (
                          <span className="text-muted-foreground ml-1">
                            {item.quantity}
                            {item.unit}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="ml-1 p-0.5 rounded hover:bg-destructive/20"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <Button
                onClick={handleGenerateRecipe}
                disabled={isLoading || displayPantry.length === 0}
                className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
                size="lg"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <ChefHat className="w-4 h-4 mr-2" />
                )}
                {t("recipe.generateButton")}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sparkles className="w-5 h-5 text-purple-500" />
                {t("recipe.title")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!recipe ? (
                <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
                  <ChefHat className="w-16 h-16 mb-4 opacity-20" />
                  <p>{t("recipe.empty")}</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-semibold">{recipe.title}</h2>
                    <p className="text-muted-foreground mt-1">{recipe.description}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {recipe.tags.map((tag) => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                      <Badge variant="secondary">
                        {t("recipe.prepTime", { minutes: recipe.prepTime })}
                      </Badge>
                      <Badge variant="secondary">
                        {t("recipe.servings", { count: recipe.servings })}
                      </Badge>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-medium mb-2">{t("recipe.ingredients")}</h3>
                    <ul className="space-y-1 text-sm">
                      {recipe.ingredients.map((item, i) => (
                        <li
                          key={i}
                          className={cn(
                            "flex justify-between",
                            !item.inPantry && "text-orange-500",
                          )}
                        >
                          <span>{item.name}</span>
                          <span className="text-muted-foreground">
                            {item.amount}
                            {item.unit}
                            {!item.inPantry && ` (${t("recipe.missing")})`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-medium mb-2">{t("recipe.steps")}</h3>
                    <ol className="space-y-2 text-sm list-decimal list-inside">
                      {recipe.steps.map((step, i) => (
                        <li key={i} className="text-muted-foreground">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>

                  {recipe.nutrition && (
                    <div className="rounded-lg bg-muted/50 p-4 space-y-3">
                      <h3 className="font-medium">{t("nutrition.title")}</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                        <div>
                          <p className="text-muted-foreground">{t("nutrition.calories")}</p>
                          <p className="font-semibold">{recipe.nutrition.calories} kcal</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">{t("nutrition.protein")}</p>
                          <p className="font-semibold">{recipe.nutrition.protein}g</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">{t("nutrition.carbs")}</p>
                          <p className="font-semibold">{recipe.nutrition.carbs}g</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">{t("nutrition.fat")}</p>
                          <p className="font-semibold">{recipe.nutrition.fat}g</p>
                        </div>
                      </div>
                      {recipe.nutrition.healthTips.length > 0 && (
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {recipe.nutrition.healthTips.map((tip, i) => (
                            <li key={i}>• {tip}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {recipe.missingItems.length > 0 && (
                    <Button
                      variant="outline"
                      onClick={handleCreateShoppingList}
                      disabled={generateListMutation.isPending}
                      className="w-full"
                    >
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      {t("shopping.generateButton")}
                    </Button>
                  )}

                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{t("recipe.rate")}</span>
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleRate(value)}
                        className="p-1"
                      >
                        <Star
                          className={cn(
                            "w-5 h-5",
                            value <= rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-muted-foreground",
                          )}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {isLoggedIn && <TastePreferencesPanel />}

        {isLoggedIn && shoppingLists.length > 0 && (
          <Card className="mt-6 border-border/50 bg-card/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                {t("shopping.title")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {shoppingLists.map((list) => (
                <div key={list.id} className="border rounded-lg p-4">
                  <h3 className="font-medium mb-3">{list.title}</h3>
                  <ul className="space-y-2">
                    {list.items.map((item) => (
                      <li key={item.id} className="flex items-center gap-3 text-sm">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={(e) =>
                            toggleItemMutation.mutate({
                              itemId: item.id,
                              checked: e.target.checked,
                            })
                          }
                        />
                        <span className={cn(item.checked && "line-through text-muted-foreground")}>
                          {item.name}
                          {item.quantity && ` - ${item.quantity}${item.unit ?? ""}`}
                        </span>
                        {item.affiliateUrl && (
                          <a
                            href={item.affiliateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto text-xs text-orange-500 hover:underline"
                          >
                            {t("shopping.buy")}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
