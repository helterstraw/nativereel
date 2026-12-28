-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,
    "refreshToken" TEXT,
    "refreshTokenExpires" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopSettings" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "planTier" TEXT NOT NULL DEFAULT 'FREE',
    "billingStatus" TEXT NOT NULL DEFAULT 'NONE',
    "trialEndsAt" TIMESTAMP(3),
    "subscriptionId" TEXT,
    "defaultLayout" TEXT NOT NULL DEFAULT 'INLINE',
    "defaultAspectRatio" TEXT NOT NULL DEFAULT 'RATIO_9_16',
    "defaultAutoplayMuted" BOOLEAN NOT NULL DEFAULT true,
    "accentColor" TEXT NOT NULL DEFAULT '#111111',
    "bubblePosition" TEXT NOT NULL DEFAULT 'bottom-right',
    "watermarkEnabled" BOOLEAN NOT NULL DEFAULT true,
    "previewMode" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReelWidget" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "placement" TEXT NOT NULL,
    "layoutStyle" TEXT NOT NULL,
    "aspectRatio" TEXT NOT NULL DEFAULT 'RATIO_9_16',
    "autoplayMuted" BOOLEAN NOT NULL DEFAULT true,
    "productGid" TEXT,
    "collectionGid" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReelWidget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReelVideo" (
    "id" TEXT NOT NULL,
    "widgetId" TEXT NOT NULL,
    "shopifyFileGid" TEXT NOT NULL,
    "hlsUrl" TEXT,
    "mp4Url" TEXT,
    "posterUrl" TEXT,
    "durationMs" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "productGid" TEXT,
    "variantGid" TEXT,
    "productTitle" TEXT,
    "productHandle" TEXT,
    "variantTitle" TEXT,
    "priceAmount" TEXT,
    "currencyCode" TEXT,
    "extraProducts" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReelVideo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReelStat" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "widgetId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "plays" INTEGER NOT NULL DEFAULT 0,
    "addToCartClicks" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ReelStat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShopSettings_shop_key" ON "ShopSettings"("shop");

-- CreateIndex
CREATE INDEX "ReelWidget_shop_idx" ON "ReelWidget"("shop");

-- CreateIndex
CREATE INDEX "ReelVideo_widgetId_idx" ON "ReelVideo"("widgetId");

-- CreateIndex
CREATE INDEX "ReelStat_shop_date_idx" ON "ReelStat"("shop", "date");

-- CreateIndex
CREATE UNIQUE INDEX "ReelStat_shop_widgetId_date_key" ON "ReelStat"("shop", "widgetId", "date");

-- AddForeignKey
ALTER TABLE "ReelVideo" ADD CONSTRAINT "ReelVideo_widgetId_fkey" FOREIGN KEY ("widgetId") REFERENCES "ReelWidget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReelStat" ADD CONSTRAINT "ReelStat_widgetId_fkey" FOREIGN KEY ("widgetId") REFERENCES "ReelWidget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

