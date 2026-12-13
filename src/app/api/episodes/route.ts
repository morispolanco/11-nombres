import { NextResponse } from 'next/server';
import { ensureDatabaseTables, prisma } from '@/lib/prisma';
import { isAdminAuthenticated } from '@/lib/auth';
import { isChapterReleasedForPublic } from '@/lib/constants';

export const runtime = 'nodejs';

function normalizeEpisodeUrl(raw: unknown): { url: string; valid: boolean } {
  const value = String(raw || '').trim();
  if (!value) return { url: '', valid: true };
  if (/^https?:\/\/\S+$/i.test(value)) return { url: value, valid: true };
  return { url: '', valid: false };
}

export async function GET(request: Request) {
  try {
    await ensureDatabaseTables();
    const { searchParams } = new URL(request.url);
    const includeAll = searchParams.get('all') === '1';
    const isAdmin = includeAll ? await isAdminAuthenticated() : false;

    const rows = await prisma.episode.findMany({
      where: isAdmin ? undefined : { status: { in: ['publicado', 'programado'] } },
      orderBy: [{ season: 'asc' }, { chapterNumber: 'asc' }],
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

    const nowMs = Date.now();
    const filtered = isAdmin
      ? rows
      : rows.filter(ch => isChapterReleasedForPublic(ch, nowMs));

    const episodes = filtered.map(({ audioUrl, ...rest }) => ({
      ...rest,
      episodeUrl: audioUrl || '',
    }));

    return NextResponse.json({ episodes });
  } catch (err) {
    console.error('GET /api/episodes error:', err);
    return NextResponse.json({ episodes: [] });
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    await ensureDatabaseTables();
    const body = await request.json();
    const title = String(body.title || '').trim();

    if (!title) {
      return NextResponse.json({ error: 'El título del capítulo es obligatorio.' }, { status: 400 });
    }

    const parsedUrl = normalizeEpisodeUrl(body.episodeUrl);
    if (!parsedUrl.valid) {
      return NextResponse.json(
        { error: 'El enlace del episodio debe comenzar con https:// o http://' },
        { status: 400 }
      );
    }

    const created = await prisma.episode.create({
      data: {
        season: String(body.season || 'T1'),
        chapterNumber: Math.max(1, Number(body.chapterNumber || 1)),
        title,
        audioUrl: parsedUrl.url,
        airDate: String(body.airDate || '2026-12-12'),
        status: String(body.status || 'publicado'),
        synopsis: String(body.synopsis || '').trim(),
      },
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

    const { audioUrl, ...rest } = created;
    return NextResponse.json({ episode: { ...rest, episodeUrl: audioUrl || '' } }, { status: 201 });
  } catch (err) {
    console.error('POST /api/episodes error:', err);
    const detail = err instanceof Error ? err.message : 'Error desconocido';
    return NextResponse.json(
      { error: `No se pudo guardar el capítulo (${detail}). Verifica DATABASE_URL en Vercel.` },
      { status: 500 }
    );
  }
}
