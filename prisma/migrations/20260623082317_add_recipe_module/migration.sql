/*
  Warnings:

  - You are about to drop the column `generated_videos_count` on the `user_stats` table. All the data in the column will be lost.
  - You are about to drop the `billing_billing_accounts` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `billing_billing_freeze_records` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `billing_billing_records` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `video_assets` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `video_generation_outputs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `video_generation_tasks` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `video_purchases` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "PantryItemSource" AS ENUM ('MANUAL', 'PHOTO', 'TEXT');

-- CreateEnum
CREATE TYPE "ShoppingListStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'ARCHIVED');

-- DropForeignKey
ALTER TABLE "billing_billing_freeze_records" DROP CONSTRAINT "billing_billing_freeze_records_billing_account_id_fkey";

-- DropForeignKey
ALTER TABLE "billing_billing_records" DROP CONSTRAINT "billing_billing_records_billing_account_id_fkey";

-- DropForeignKey
ALTER TABLE "video_assets" DROP CONSTRAINT "video_assets_user_id_fkey";

-- DropForeignKey
ALTER TABLE "video_generation_outputs" DROP CONSTRAINT "video_generation_outputs_task_id_fkey";

-- DropForeignKey
ALTER TABLE "video_generation_tasks" DROP CONSTRAINT "video_generation_tasks_user_id_fkey";

-- DropForeignKey
ALTER TABLE "video_purchases" DROP CONSTRAINT "video_purchases_task_id_fkey";

-- DropForeignKey
ALTER TABLE "video_purchases" DROP CONSTRAINT "video_purchases_user_id_fkey";

-- AlterTable
ALTER TABLE "user_stats" DROP COLUMN "generated_videos_count";

-- DropTable
DROP TABLE "billing_billing_accounts";

-- DropTable
DROP TABLE "billing_billing_freeze_records";

-- DropTable
DROP TABLE "billing_billing_records";

-- DropTable
DROP TABLE "video_assets";

-- DropTable
DROP TABLE "video_generation_outputs";

-- DropTable
DROP TABLE "video_generation_tasks";

-- DropTable
DROP TABLE "video_purchases";

-- DropEnum
DROP TYPE "BillingAccountStatus";

-- DropEnum
DROP TYPE "BillingAccountType";

-- DropEnum
DROP TYPE "BillingBusinessType";

-- DropEnum
DROP TYPE "BillingFreezeStatus";

-- DropEnum
DROP TYPE "BillingOperationType";

-- DropEnum
DROP TYPE "BillingRecordStatus";

-- DropEnum
DROP TYPE "BillingSubAccountType";

-- DropEnum
DROP TYPE "VideoPurchaseStatus";

-- DropEnum
DROP TYPE "VideoPurchaseType";

-- DropEnum
DROP TYPE "VideoTaskType";

-- CreateTable
CREATE TABLE "pantry_items" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" TEXT,
    "unit" TEXT,
    "category" TEXT,
    "source" "PantryItemSource" NOT NULL DEFAULT 'MANUAL',
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pantry_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recipe_records" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "ingredients" JSONB NOT NULL,
    "steps" JSONB NOT NULL,
    "nutrition" JSONB,
    "missing_items" JSONB,
    "prep_time" INTEGER,
    "cook_time" INTEGER,
    "servings" INTEGER,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "rating" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recipe_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_taste_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "dietary_tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "allergies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cuisine_prefs" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "spice_level" INTEGER NOT NULL DEFAULT 3,
    "learned_prefs" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_taste_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shopping_lists" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "recipe_id" TEXT,
    "title" TEXT NOT NULL,
    "status" "ShoppingListStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shopping_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shopping_list_items" (
    "id" TEXT NOT NULL,
    "shopping_list_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" TEXT,
    "unit" TEXT,
    "checked" BOOLEAN NOT NULL DEFAULT false,
    "affiliate_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shopping_list_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pantry_items_user_id_created_at_idx" ON "pantry_items"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "recipe_records_user_id_created_at_idx" ON "recipe_records"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_taste_profiles_user_id_key" ON "user_taste_profiles"("user_id");

-- CreateIndex
CREATE INDEX "shopping_lists_user_id_status_idx" ON "shopping_lists"("user_id", "status");

-- CreateIndex
CREATE INDEX "shopping_list_items_shopping_list_id_idx" ON "shopping_list_items"("shopping_list_id");

-- AddForeignKey
ALTER TABLE "pantry_items" ADD CONSTRAINT "pantry_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipe_records" ADD CONSTRAINT "recipe_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_taste_profiles" ADD CONSTRAINT "user_taste_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_lists" ADD CONSTRAINT "shopping_lists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shopping_list_items" ADD CONSTRAINT "shopping_list_items_shopping_list_id_fkey" FOREIGN KEY ("shopping_list_id") REFERENCES "shopping_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
