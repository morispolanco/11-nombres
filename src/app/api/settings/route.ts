import { NextResponse } from 'next/server';
import { ensureDatabaseTables, prisma } from '@/lib/prisma';
import { isAdminAuthenticated } from '@/lib/auth';
import { DEFAULT_WA_CHANNEL_URL } from '@/lib/constants';

const WA_KEY = 'wa_channel_url';

export async function GET() {
  try {
    await ensureDatabaseTables();
    const row = await prisma.siteSetting.findUnique({ where: { key: WA_KEY } });
    return NextResponse.json({ waChannelUrl: row?.value || DEFAULT_WA_CHANNEL_URL });
  } catch {
    return NextResponse.json({ waChannelUrl: DEFAULT_WA_CHANNEL_URL });
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  try {
    await ensureDatabaseTables();
    const body = await request.json();
    const url = String(body?.waChannelUrl || '').trim();
    if (!url.startsWith('https://')) {
      return NextResponse.json({ error: 'La URL debe comenzar con https://' }, { status: 400 });
    }
    await prisma.siteSetting.upsert({
      where: { key: WA_KEY },
      update: { value: url },
      create: { key: WA_KEY, value: url },
    });
    return NextResponse.json({ waChannelUrl: url });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Error de base de datos';
    return NextResponse.json({ error: `Error guardando configuración: ${detail}` }, { status: 500 });
  }
}
