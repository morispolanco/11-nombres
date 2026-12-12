import PublicPortal from '@/components/PublicPortal';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_WA_CHANNEL_URL,
  EpisodeDTO,
  isEpisodeReleasedForPublic,
  UpcomingEpisodePreview,
} from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let episodes: EpisodeDTO[] = [];
  let nextUpcoming: UpcomingEpisodePreview | null = null;
  let waChannelUrl = DEFAULT_WA_CHANNEL_URL;

  try {
    const [epRows, setting] = await Promise.all([
      prisma.episode.findMany({
        where: { status: { in: ['publicado', 'programado'] } },
        orderBy: [{ season: 'asc' }, { chapterNumber: 'asc' }],
      }),
      prisma.siteSetting.findUnique({ where: { key: 'wa_channel_url' } }),
    ]);

    const nowMs = Date.now();
    const released = epRows.filter(e => isEpisodeReleasedForPublic(e, nowMs));
    const upcoming = epRows
      .filter(e => e.status === 'programado' && !isEpisodeReleasedForPublic(e, nowMs))
      .sort((a, b) => a.airDate.localeCompare(b.airDate) || a.chapterNumber - b.chapterNumber);

    if (upcoming.length > 0) {
      nextUpcoming = {
        season: upcoming[0].season,
        chapterNumber: upcoming[0].chapterNumber,
        title: upcoming[0].title,
        airDate: upcoming[0].airDate,
      };
    }

    episodes = released.map(e => ({
      id: e.id,
      season: e.season,
      chapterNumber: e.chapterNumber,
      title: e.title,
      airDate: e.airDate,
      status: e.status,
      synopsis: e.synopsis,
      fileName: e.fileName,
      mimeType: e.mimeType,
      fileSize: e.fileSize,
      durationSec: e.durationSec,
      audioUrl: e.audioUrl,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString(),
    }));
    if (setting?.value) waChannelUrl = setting.value;
  } catch {
    // Graceful fallback before first prisma db push
  }

  return (
    <PublicPortal
      initialEpisodes={episodes}
      nextUpcoming={nextUpcoming}
      waChannelUrl={waChannelUrl}
    />
  );
}
