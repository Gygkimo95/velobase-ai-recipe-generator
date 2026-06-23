"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/trpc/react";
import { toast } from "sonner";

const DIETARY_OPTIONS = ["素食", "低卡", "高蛋白", "无麸质", "低钠"];
const CUISINE_OPTIONS = ["中式", "日式", "西式", "韩式", "地中海"];
const ALLERGY_OPTIONS = ["花生", "海鲜", "乳制品", "鸡蛋", "坚果"];

export function TastePreferencesPanel() {
  const t = useTranslations("recipe.preferences");
  const { data: profile } = api.recipe.getTasteProfile.useQuery();
  const updateMutation = api.recipe.updateTasteProfile.useMutation({
    onSuccess: () => toast.success(t("saved")),
  });

  const [dietaryTags, setDietaryTags] = useState<string[]>([]);
  const [cuisinePrefs, setCuisinePrefs] = useState<string[]>([]);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [spiceLevel, setSpiceLevel] = useState(3);

  useEffect(() => {
    if (profile) {
      setDietaryTags(profile.dietaryTags);
      setCuisinePrefs(profile.cuisinePrefs);
      setAllergies(profile.allergies);
      setSpiceLevel(profile.spiceLevel);
    }
  }, [profile]);

  const toggle = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };

  const handleSave = () => {
    updateMutation.mutate({ dietaryTags, cuisinePrefs, allergies, spiceLevel });
  };

  return (
    <Card className="mt-6 border-border/50 bg-card/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Settings2 className="w-5 h-5" />
          {t("title")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground mb-2">{t("dietary")}</p>
          <div className="flex flex-wrap gap-2">
            {DIETARY_OPTIONS.map((option) => (
              <Badge
                key={option}
                variant={dietaryTags.includes(option) ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => toggle(dietaryTags, option, setDietaryTags)}
              >
                {option}
              </Badge>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm text-muted-foreground mb-2">{t("cuisine")}</p>
          <div className="flex flex-wrap gap-2">
            {CUISINE_OPTIONS.map((option) => (
              <Badge
                key={option}
                variant={cuisinePrefs.includes(option) ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => toggle(cuisinePrefs, option, setCuisinePrefs)}
              >
                {option}
              </Badge>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm text-muted-foreground mb-2">{t("allergies")}</p>
          <div className="flex flex-wrap gap-2">
            {ALLERGY_OPTIONS.map((option) => (
              <Badge
                key={option}
                variant={allergies.includes(option) ? "destructive" : "outline"}
                className="cursor-pointer"
                onClick={() => toggle(allergies, option, setAllergies)}
              >
                {option}
              </Badge>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm text-muted-foreground mb-2">
            {t("spiceLevel")}: {spiceLevel}/5
          </p>
          <input
            type="range"
            min={1}
            max={5}
            value={spiceLevel}
            onChange={(e) => setSpiceLevel(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <Button onClick={handleSave} disabled={updateMutation.isPending}>
          {t("save")}
        </Button>
      </CardContent>
    </Card>
  );
}
