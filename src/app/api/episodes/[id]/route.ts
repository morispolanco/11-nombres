import { NextResponse } from 'next/server';
import { ensureDatabaseTables, prisma } from '@/lib/prisma';
import { isAdminAuthenticated } from '@/lib/auth';

export const runtime = 'nodejs';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    await ensureDatabaseTables();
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
    if (body.episodeUrl !== undefined) {
      const cleanUrl = String(body.episodeUrl || '').trim();
      if (cleanUrl && !/^https?:\/\/\S+$/i.test(cleanUrl)) {
        return NextResponse.json(
          { error: 'El enlace del episodio debe comenzar con https:// o http://' },
          { status: 400 }
        );
      }
      data.audioUrl = cleanUrl;
    }

    const updated = await prisma.episode.update({
      where: { id },
      data,
      select: {
        id: true,
        season: true,
        chapterNumber: true,
        title: true,
        audioUrl: true,
        airDate: true,
        status: true,
        synopsis: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    const { audioUrl, ...rest } = updated;
    return NextResponse.json({ episode: { ...rest, episodeUrl: audioUrl || '' } });
  } catch (err) {
    console.error('PATCH /api/episodes/[id] error:', err);
    const detail = err instanceof Error ? err.message : 'Error desconocido';
    return NextResponse.json({ error: `No se pudo actualizar (${detail}).` }, { status: 500 });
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
    await ensureDatabaseTables();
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
