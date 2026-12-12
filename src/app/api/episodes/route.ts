import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAdminAuthenticated } from '@/lib/auth';
import { isEpisodeReleasedForPublic } from '@/lib/constants';

export const runtime = 'nodejs';

function isValidAudioUrl(url: string): boolean {
  return /^https?:\/\/.+/i.test(url);
}

function extractFileNameFromUrl(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    const base = pathname.split('/').filter(Boolean).pop();
    return base ? decodeURIComponent(base) : 'capitulo.mp3';
  } catch {
    return 'capitulo.mp3';
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeAll = searchParams.get('all') === '1';
    const isAdmin = includeAll ? await isAdminAuthenticated() : false;

    const rows = await prisma.episode.findMany({
      where: isAdmin ? undefined : { status: { in: ['publicado', 'programado'] } },
      orderBy: [{ season: 'asc' }, { chapterNumber: 'asc' }],
    });

    const nowMs = Date.now();
    const episodes = isAdmin
      ? rows
      : rows.filter(ep => isEpisodeReleasedForPublic(ep, nowMs));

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
    const body = await request.json();
    const title = String(body.title || '').trim();
    const audioUrl = String(body.audioUrl || '').trim();

    if (!title) {
      return NextResponse.json({ error: 'El título es obligatorio.' }, { status: 400 });
    }
    if (!isValidAudioUrl(audioUrl)) {
      return NextResponse.json(
        { error: 'Ingresa una URL válida de audio que comience con https:// o http://.' },
        { status: 400 }
      );
    }

    const fileName = String(body.fileName || '').trim() || extractFileNameFromUrl(audioUrl);

    const episode = await prisma.episode.create({
      data: {
        season: String(body.season || 'T1'),
        chapterNumber: Math.max(1, Number(body.chapterNumber || 1)),
        title,
        airDate: String(body.airDate || '2026-12-12'),
        status: String(body.status || 'publicado'),
        synopsis: String(body.synopsis || '').trim(),
        fileName,
        mimeType: String(body.mimeType || 'audio/mpeg'),
        fileSize: Math.max(0, Number(body.fileSize || 0)),
        durationSec: Math.max(0, Number(body.durationSec || 0)),
        audioUrl,
        blobPathname: null,
      },
    });

    return NextResponse.json({ episode }, { status: 201 });
  } catch (err) {
    console.error('POST /api/episodes error:', err);
    return NextResponse.json({ error: 'No se pudo guardar el capítulo.' }, { status: 500 });
  }
}
