export const DEFAULT_WA_CHANNEL_URL =
  process.env.NEXT_PUBLIC_WA_CHANNEL_URL ||
  'https://whatsapp.com/channel/0029VbE9p5s9sBI3BexoyT09';

export const SEASON_NAMES: Record<string, string> = {
  T1: 'Temporada 1 · Palabra de Hombre',
  T2: 'Temporada 2 · Aguas de Tamasulapa',
  T3: 'Temporada 3 · Sombra del Suchitán',
};

export interface ChapterDTO {
  id: string;
  season: string;
  chapterNumber: number;
  title: string;
  episodeUrl?: string;
  airDate: string;
  status: string;
  synopsis: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpcomingChapterPreview {
  season: string;
  chapterNumber: number;
  title: string;
  airDate: string;
}

export function isChapterReleasedForPublic(
  ch: { status: string; airDate: string },
  nowMs: number = Date.now()
): boolean {
  if (ch.status === 'publicado') return true;
  if (ch.status === 'programado' && /^\d{4}-\d{2}-\d{2}$/.test(ch.airDate || '')) {
    const releaseMs = Date.parse(`${ch.airDate}T17:00:00-06:00`);
    if (Number.isFinite(releaseMs) && nowMs >= releaseMs) return true;
  }
  return false;
}

export function buildWhatsAppCaption(ch: ChapterDTO, waChannelUrl: string): string {
  const seasonLabel = SEASON_NAMES[ch.season] || ch.season;
  const syn = ch.synopsis ? `\n\n${ch.synopsis}` : '';
  const listenUrl = ch.episodeUrl?.trim() || waChannelUrl;
  return `🎙️ *LOS ONCE NOMBRES* · ${seasonLabel}
📻 *Capítulo ${ch.chapterNumber}: ${ch.title}*${syn}

🕔 Emisión diaria 5:00 PM (hora de Guatemala)
📍 Asunción Mita, Jutiapa
👉 Escúchalo aquí:
${listenUrl}`;
}
