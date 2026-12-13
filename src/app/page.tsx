import PublicPortal from '@/components/PublicPortal';
import { ensureDatabaseTables, prisma } from '@/lib/prisma';
import {
  ChapterDTO,
  DEFAULT_WA_CHANNEL_URL,
  isChapterReleasedForPublic,
  UpcomingChapterPreview,
} from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let chapters: ChapterDTO[] = [];
  let nextUpcoming: UpcomingChapterPreview | null = null;
  let waChannelUrl = DEFAULT_WA_CHANNEL_URL;

  try {
    await ensureDatabaseTables();
    const [rows, setting] = await Promise.all([
      prisma.episode.findMany({
        where: { status: { in: ['publicado', 'programado'] } },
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
      }),
      prisma.siteSetting.findUnique({ where: { key: 'wa_channel_url' } }),
    ]);

    const nowMs = Date.now();
    const released = rows.filter(c => isChapterReleasedForPublic(c, nowMs));
    const upcoming = rows
      .filter(c => c.status === 'programado' && !isChapterReleasedForPublic(c, nowMs))
      .sort((a, b) => a.airDate.localeCompare(b.airDate) || a.chapterNumber - b.chapterNumber);

    if (upcoming.length > 0) {
      nextUpcoming = {
        season: upcoming[0].season,
        chapterNumber: upcoming[0].chapterNumber,
        title: upcoming[0].title,
        airDate: upcoming[0].airDate,
      };
    }

    chapters = released.map(c => ({
      id: c.id,
      season: c.season,
      chapterNumber: c.chapterNumber,
      title: c.title,
      episodeUrl: c.audioUrl || '',
      airDate: c.airDate,
      status: c.status,
      synopsis: c.synopsis,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));
    if (setting?.value) waChannelUrl = setting.value;
  } catch {
    // Graceful empty render if DATABASE_URL is not configured yet
  }

  return (
    <PublicPortal
      initialChapters={chapters}
      nextUpcoming={nextUpcoming}
      waChannelUrl={waChannelUrl}
    />
  );
}
