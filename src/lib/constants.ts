export const DEFAULT_WA_CHANNEL_URL =
  process.env.NEXT_PUBLIC_WA_CHANNEL_URL ||
  'https://whatsapp.com/channel/0029VbE9p5s9sBI3BexoyT09';

export const SEASON_NAMES: Record<string, string> = {
  T1: 'Temporada 1 · Palabra de Hombre',
  T2: 'Temporada 2 · Aguas de Tamasulapa',
  T3: 'Temporada 3 · Sombra del Suchitán',
};

export interface EpisodeDTO {
  id: string;
  season: string;
  chapterNumber: number;
  title: string;
  airDate: string;
  status: string;
  synopsis: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  durationSec: number;
  audioUrl: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpcomingEpisodePreview {
  season: string;
  chapterNumber: number;
  title: string;
  airDate: string;
}

/**
 * Determina si un capítulo ya debe aparecer en el portal público:
 * - "publicado": siempre visible.
 * - "programado": se desbloquea automáticamente al llegar su airDate a las 5:00 PM hora de Guatemala (UTC-6).
 * - "borrador": oculto al público.
 */
export function isEpisodeReleasedForPublic(
  ep: { status: string; airDate: string },
  nowMs: number = Date.now()
): boolean {
  if (ep.status === 'publicado') return true;
  if (ep.status === 'programado' && /^\d{4}-\d{2}-\d{2}$/.test(ep.airDate || '')) {
    const releaseMs = Date.parse(`${ep.airDate}T17:00:00-06:00`);
    if (Number.isFinite(releaseMs) && nowMs >= releaseMs) {
      return true;
    }
  }
  return false;
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function formatMB(bytes: number): string {
  return ((bytes || 0) / (1024 * 1024)).toFixed(2) + ' MB';
}

export function buildWhatsAppCaption(ep: EpisodeDTO, waChannelUrl: string): string {
  const seasonLabel = SEASON_NAMES[ep.season] || ep.season;
  const syn = ep.synopsis ? `

${ep.synopsis}` : '';
  return `🎙️ *ONCE NOMBRES* · ${seasonLabel}
📻 *Capítulo ${ep.chapterNumber}: ${ep.title}*${syn}

🕔 Emisión diaria 5:00 PM (hora de Guatemala)
📍 Asunción Mita, Jutiapa
👉 Escúchalo gratis en nuestro Canal Oficial de WhatsApp:
${waChannelUrl}`;
}
