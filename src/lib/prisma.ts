import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  tablesReady?: boolean;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

/**
 * Crea automáticamente las tablas si aún no existen en PostgreSQL,
 * evitando errores 500 en el primer despliegue en Vercel.
 */
export async function ensureDatabaseTables(): Promise<void> {
  if (globalForPrisma.tablesReady) return;
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "Episode" (
      "id" TEXT NOT NULL,
      "season" TEXT NOT NULL DEFAULT 'T1',
      "chapterNumber" INTEGER NOT NULL,
      "title" TEXT NOT NULL,
      "airDate" TEXT NOT NULL DEFAULT '2026-12-12',
      "status" TEXT NOT NULL DEFAULT 'publicado',
      "synopsis" TEXT NOT NULL DEFAULT '',
      "fileName" TEXT NOT NULL DEFAULT '',
      "mimeType" TEXT NOT NULL DEFAULT '',
      "fileSize" INTEGER NOT NULL DEFAULT 0,
      "durationSec" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "audioUrl" TEXT NOT NULL DEFAULT '',
      "blobPathname" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Episode_pkey" PRIMARY KEY ("id")
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "SiteSetting" (
      "key" TEXT NOT NULL,
      "value" TEXT NOT NULL,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("key")
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "PageVisit" (
      "id" TEXT NOT NULL,
      "visitorId" TEXT NOT NULL,
      "sessionId" TEXT NOT NULL DEFAULT '',
      "path" TEXT NOT NULL DEFAULT '/',
      "referrer" TEXT NOT NULL DEFAULT 'Directo',
      "country" TEXT NOT NULL DEFAULT '',
      "region" TEXT NOT NULL DEFAULT '',
      "city" TEXT NOT NULL DEFAULT '',
      "device" TEXT NOT NULL DEFAULT 'Escritorio',
      "browser" TEXT NOT NULL DEFAULT 'Otro',
      "durationSec" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "PageVisit_pkey" PRIMARY KEY ("id")
    );
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "PageVisit_createdAt_idx" ON "PageVisit"("createdAt");
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "PageVisit_visitorId_idx" ON "PageVisit"("visitorId");
  `);
  globalForPrisma.tablesReady = true;
}
