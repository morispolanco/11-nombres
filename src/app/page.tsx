import PublicPortal from '@/components/PublicPortal';
import { prisma } from '@/lib/prisma';
import { DEFAULT_WA_CHANNEL_URL, EpisodeDTO } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let episodes: EpisodeDTO[] = [];
  let waChannelUrl = DEFAULT_WA_CHANNEL_URL;

  try {
    const [epRows, setting] = await Promise.all([
      prisma.episode.findMany({
        where: { status: 'publicado' },
        orderBy: [{ season: 'asc' }, { chapterNumber: 'asc' }],
      }),
      prisma.siteSetting.findUnique({ where: { key: 'wa_channel_url' } }),
    ]);

    episodes = epRows.map(e => ({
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

  return <PublicPortal initialEpisodes={episodes} waChannelUrl={waChannelUrl} />;
}
