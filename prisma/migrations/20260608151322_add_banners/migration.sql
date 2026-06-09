-- CreateTable
CREATE TABLE "banners" (
    "id" TEXT NOT NULL,
    "tag" TEXT,
    "title" TEXT NOT NULL,
    "desc" TEXT,
    "imageUrl" TEXT,
    "theme" TEXT NOT NULL DEFAULT 'warm',
    "linkType" TEXT NOT NULL DEFAULT 'none',
    "linkValue" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "banners_pkey" PRIMARY KEY ("id")
);
