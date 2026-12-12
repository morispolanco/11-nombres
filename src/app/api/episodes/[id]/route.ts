import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminAuthenticated } from '@/lib/auth';

export const runtime = 'nodejs';

function extractFileNameFromUrl(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    const base = pathname.split('/').filter(Boolean).pop();
    return base ? decodeURIComponent(base) : 'capitulo.mp3';
  } catch {
    return 'capitulo.mp3';
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.episode.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Capítulo no encontrado' }, { status: 404 });
    }

    const body = await request.json();
    const data: Record<string, unknown> = {};

    if (body.status !== undefined) data.status = String(body.status);
    if (body.title !== undefined) data.title = String(body.title).trim();
    if (body.season !== undefined) data.season = String(body.season);
    if (body.chapterNumber !== undefined) data.chapterNumber = Math.max(1, Number(body.chapterNumber));
    if (body.airDate !== undefined) data.airDate = String(body.airDate);
    if (body.synopsis !== undefined) data.synopsis = String(body.synopsis).trim();
    if (body.durationSec !== undefined) data.durationSec = Math.max(0, Number(body.durationSec));

    if (body.audioUrl !== undefined) {
      const url = String(body.audioUrl).trim();
      if (!/^https?:\/\/.+/i.test(url)) {
        return NextResponse.json(
          { error: 'Ingresa una URL válida que comience con https:// o http://.' },
          { status: 400 }
        );
      }
      data.audioUrl = url;
      data.fileName = String(body.fileName || '').trim() || extractFileNameFromUrl(url);
    }

    const updated = await prisma.episode.update({ where: { id }, data });
    return NextResponse.json({ episode: updated });
  } catch (err) {
    console.error('PATCH /api/episodes/[id] error:', err);
    return NextResponse.json({ error: 'No se pudo actualizar el capítulo.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.episode.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Capítulo no encontrado' }, { status: 404 });
    }

    await prisma.episode.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('DELETE /api/episodes/[id] error:', err);
    return NextResponse.json({ error: 'No se pudo eliminar el capítulo.' }, { status: 500 });
  }
}
