"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { Header } from "@/components/layout/header";
import { Background } from "@/components/layout/background";
import { SiteFooter } from "@/components/layout/site-footer";
import { Features } from "@/components/landing/features";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import { ArrowRight, ChefHat } from "lucide-react";

export default function HomePage() {
  const t = useTranslations("landing");

  return (
    <div
      className={cn(
        "w-full bg-background text-foreground font-sans selection:bg-primary/30 relative",
        "min-h-screen overflow-y-auto overflow-x-hidden"
      )}
    >
      <Background />
      <Header />

      <main className="relative z-10 flex flex-col items-center w-full px-4 pt-24 pb-8 min-h-[calc(100vh-80px)] justify-center">
        <div className="relative w-full max-w-4xl mx-auto text-center mb-12 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-1000 fill-mode-both">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/10 text-orange-500 text-sm font-medium">
            <ChefHat className="w-4 h-4" />
            VeloChef
          </div>
          <h1 className="font-poppins font-medium text-5xl md:text-7xl tracking-tight text-foreground drop-shadow-sm">
            {t("hero.titleLine1")}{" "}
            <br className="hidden md:block" />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 animate-gradient-x">
              {t("hero.titleLine2")}
            </span>
          </h1>
          <p className="font-sans text-lg md:text-xl text-muted-foreground/80 max-w-2xl mx-auto font-light tracking-wide">
            {t("hero.subtitle")}
            <br className="hidden sm:block" />
            <span className="text-foreground/80">
              {t("hero.subtitleAccent")}
            </span>
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link href="/kitchen">
              <Button
                size="lg"
                className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white px-8 h-12 text-base"
              >
                {t("hero.cta")}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <a href="#features">
              <Button size="lg" variant="outline" className="h-12 px-8 text-base">
                {t("hero.ctaSecondary")}
              </Button>
            </a>
          </div>
        </div>
      </main>

      <div id="features">
        <Features />
      </div>

      <SiteFooter />
    </div>
  );
}
