'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Headphones,
  MessageCircle,
  Radio,
  Search,
  Share2,
} from 'lucide-react';
import {
  buildWhatsAppCaption,
  ChapterDTO,
  SEASON_NAMES,
  UpcomingChapterPreview,
} from '@/lib/constants';

interface Props {
  initialChapters: ChapterDTO[];
  nextUpcoming: UpcomingChapterPreview | null;
  waChannelUrl: string;
}

export default function PublicPortal({
  initialChapters,
  nextUpcoming,
  waChannelUrl,
}: Props) {
  const [seasonFilter, setSeasonFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [expandedId, setExpandedId] = useState<string | null>(
    initialChapters.length ? initialChapters[initialChapters.length - 1].id : null
  );

  // Live Guatemala 5:00 PM clock
  const [gtClock, setGtClock] = useState('--:--:--');
  const [gtMini, setGtMini] = useState('5 PM GT en --:--');
  const [heroCountdown, setHeroCountdown] = useState('--:--:--');
  const [isLiveWindow, setIsLiveWindow] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(prev => (prev === msg ? null : prev)), 3200);
  };

  useEffect(() => {
    const tick = () => {
      const fmt = new Intl.DateTimeFormat('es-GT', {
        timeZone: 'America/Guatemala',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(new Date());
      const [h, m, s] = fmt.split(':').map(Number);
      const nowSec = (h || 0) * 3600 + (m || 0) * 60 + (s || 0);
      const start = 17 * 3600;
      const end = 17 * 3600 + 1800;
      setGtClock(fmt);

      if (nowSec >= start && nowSec < end) {
        const rem = end - nowSec;
        const rm = String(Math.floor(rem / 60)).padStart(2, '0');
        const rs = String(rem % 60).padStart(2, '0');
        setIsLiveWindow(true);
        setGtMini(`EN EMISIÓN · restan ${rm}:${rs}`);
        setHeroCountdown(`AL AIRE (${rm}:${rs})`);
      } else {
        let diff = start - nowSec;
        if (diff <= 0) diff += 86400;
        const dh = String(Math.floor(diff / 3600)).padStart(2, '0');
        const dm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const ds = String(diff % 60).padStart(2, '0');
        setIsLiveWindow(false);
        setGtMini(`5 PM GT en ${dh}h ${dm}m`);
        setHeroCountdown(`${dh}:${dm}:${ds}`);
      }
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, []);

  const filteredChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = initialChapters.filter(ch => {
      const matchSeason = seasonFilter === 'all' || ch.season === seasonFilter;
      const matchQuery =
        !q ||
        ch.title.toLowerCase().includes(q) ||
        ch.synopsis.toLowerCase().includes(q) ||
        String(ch.chapterNumber).includes(q);
      return matchSeason && matchQuery;
    });
    return sortOrder === 'desc' ? [...list].reverse() : list;
  }, [initialChapters, seasonFilter, query, sortOrder]);

  const joinWhatsApp = () => {
    window.open(waChannelUrl, '_blank', 'noopener,noreferrer');
    showToast('Abriendo el Canal Oficial de WhatsApp...');
  };

  const shareWhatsApp = (ch?: ChapterDTO | null) => {
    const txt = ch
      ? buildWhatsAppCaption(ch, waChannelUrl)
      : `¡Gran estreno el 12 de diciembre! Escucha "Los Once Nombres" (Temporada 1: Palabra de Hombre), la primera radionovela miteca. Todos los días a las 5:00 PM hora de Guatemala por el Canal Oficial de WhatsApp: ${waChannelUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
  };

  const copyChannelLink = async () => {
    try {
      await navigator.clipboard.writeText(waChannelUrl);
      showToast('Enlace del canal de WhatsApp copiado.');
    } catch {
      showToast('Enlace: ' + waChannelUrl);
    }
  };

  return (
    <>
      {/* Header limpio sin enlaces a admin */}
      <header className="sticky top-0 z-40 bg-studio-950/95 backdrop-blur-md border-b border-studio-700/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-carmesi-500 to-ambar-500 flex items-center justify-center shadow-lg shrink-0">
              <Radio className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-marfil truncate">
                Los Once Nombres
              </h1>
              <p className="text-[11px] text-ambar-300/90 uppercase tracking-wider truncate">
                Primera Radionovela Miteca · Asunción Mita
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-sm text-stone-300" aria-label="Secciones">
            <a href="#indice-capitulos" className="text-ambar-300 font-semibold hover:text-ambar-400 transition">
              Índice de capítulos
            </a>
            <a href="#temporadas" className="hover:text-ambar-300 transition">Temporadas</a>
            <a href="#estampas" className="hover:text-ambar-300 transition">Estampas Mitecas</a>
            <a href="#como-escuchar" className="hover:text-ambar-300 transition">Canal WhatsApp</a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex flex-col items-end text-right pr-2 border-r border-studio-800">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isLiveWindow ? 'bg-whatsapp-500 on-air-pulse' : 'bg-ambar-400'}`} />
                <span className="text-xs font-mono font-semibold text-marfil">{gtClock}</span>
                <span className="text-[10px] text-stone-400">GT</span>
              </div>
              <span className="text-[11px] text-ambar-300 font-medium">{gtMini}</span>
            </div>
            <button
              type="button"
              onClick={joinWhatsApp}
              className="px-3.5 py-2 rounded-xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 font-bold text-xs sm:text-sm transition flex items-center gap-1.5 shadow-lg"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Unirme al Canal</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-12">
        {/* HERO CON PÓSTER OFICIAL */}
        <section className="rounded-3xl overflow-hidden border border-studio-700 bg-gradient-to-br from-studio-900 via-studio-950 to-carmesi-900/35 radio-glow p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Póster oficial subido por el autor */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative rounded-2xl overflow-hidden border-2 border-ambar-400/50 shadow-2xl max-w-md w-full aspect-square bg-studio-950">
                <img
                  src="/images/los-once-nombres-poster.jpg"
                  alt="Póster oficial de Los Once Nombres"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Información y llamado al Canal de WhatsApp */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-carmesi-500/20 border border-carmesi-500/50 text-xs font-semibold text-carmesi-200 tracking-wide">
                  <span className="w-2 h-2 rounded-full bg-carmesi-500 on-air-pulse" />
                  <span>{isLiveWindow ? 'CAPÍTULO EN EMISIÓN · 5:00 PM GT' : 'GRAN ESTRENO · 12 DE DICIEMBRE · 5:00 PM GT'}</span>
                </span>
                <span className="px-3 py-1 rounded-full bg-studio-900 border border-ambar-400/40 text-xs text-ambar-300 font-medium">
                  Asunción Mita, Jutiapa
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] text-ambar-400">
                  Primera Radionovela Miteca · Varias Temporadas
                </p>
                <h2 className="font-serif text-4xl sm:text-5xl font-bold text-marfil leading-[1.08]">
                  Los Once Nombres
                </h2>
                <p className="font-serif italic text-xl sm:text-2xl text-ambar-300">
                  Temporada 1: «Palabra de Hombre»
                </p>
              </div>

              <p className="text-sm sm:text-base text-stone-200 leading-relaxed">
                Entre el puente de Tamasulapa, la plaza de la Municipalidad y los potreros al pie del Volcán Suchitán, once nombres guardan una deuda y un juramento que el tiempo jamás pudo borrar. Cada tarde a las <strong className="text-ambar-300">5:00 PM, hora de Guatemala</strong>, se estrena un nuevo capítulo en nuestro Canal Oficial de WhatsApp.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={joinWhatsApp}
                  className="px-6 py-3.5 rounded-2xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 font-extrabold text-sm sm:text-base transition flex items-center gap-2 wa-glow"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>Escuchar gratis en WhatsApp</span>
                </button>
                <a
                  href="#indice-capitulos"
                  className="px-5 py-3.5 rounded-2xl bg-studio-900 hover:bg-studio-800 border border-ambar-400/50 text-marfil font-semibold text-sm transition flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4 text-ambar-400" />
                  <span>Ver índice de capítulos</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10 text-xs text-stone-300">
                <span>Emisión: <strong className="text-marfil">Todos los días · 5:00 PM (GT)</strong></span>
                <span className="font-mono text-ambar-300 font-semibold">Próxima cita: {heroCountdown}</span>
              </div>
            </div>
          </div>
        </section>

        {/* ÍNDICE DE CAPÍTULOS COMENTADOS (SOLO TEXTO / SIN AUDIO EN LA PÁGINA) */}
        <section id="indice-capitulos" className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-ambar-400">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Guía de Episodios · Actualización Diaria 5:00 PM</span>
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-marfil">
                Índice de capítulos comentados
              </h3>
              <p className="text-xs text-stone-400">
                {initialChapters.length === 0
                  ? 'Cada tarde a las 5:00 PM se suma aquí el resumen comentado del capítulo estrenado en WhatsApp.'
                  : `${initialChapters.length} ${initialChapters.length === 1 ? 'capítulo comentado' : 'capítulos comentados'} hasta hoy · Escucha los episodios completos en el Canal de WhatsApp.`}
              </p>
            </div>

            {nextUpcoming && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-ambar-500/10 border border-ambar-400/35 text-xs text-ambar-300">
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>
                  Próximo capítulo: <strong>Cap. {nextUpcoming.chapterNumber}</strong> ({nextUpcoming.airDate} · 5:00 PM GT)
                </span>
              </div>
            )}
          </div>

          {/* Filtros de temporada, búsqueda y orden */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl bg-studio-900/80 border border-studio-700 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'all', label: 'Todas' },
                { key: 'T1', label: 'T1 · Palabra de Hombre' },
                { key: 'T2', label: 'T2 · Aguas de Tamasulapa' },
                { key: 'T3', label: 'T3 · Sombra del Suchitán' },
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSeasonFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    seasonFilter === tab.key
                      ? 'bg-carmesi-500 text-white shadow'
                      : 'bg-studio-950 text-stone-300 hover:text-ambar-300 border border-studio-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Buscar capítulo o título..."
                  className="w-full bg-studio-950 border border-studio-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-marfil focus:outline-none focus:border-ambar-400"
                />
              </div>
              <button
                type="button"
                onClick={() => setSortOrder(prev => (prev === 'desc' ? 'asc' : 'desc'))}
                className="px-3 py-1.5 rounded-xl bg-studio-950 border border-studio-700 hover:border-ambar-400 text-xs text-stone-200 flex items-center gap-1.5 shrink-0"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-ambar-300" />
                <span>{sortOrder === 'desc' ? 'Recientes' : 'Cap. 1 → N'}</span>
              </button>
            </div>
          </div>

          {filteredChapters.length === 0 ? (
            <div className="rounded-2xl bg-studio-900/90 border border-studio-700 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-ambar-500/15 border border-ambar-400/30 flex items-center justify-center shrink-0">
                  <CalendarClock className="w-6 h-6 text-ambar-300" />
                </div>
                <div>
                  <h4 className="font-serif text-lg font-bold text-marfil">
                    {initialChapters.length === 0
                      ? 'Gran Estreno · 12 de diciembre a las 5:00 PM (GT)'
                      : 'No hay capítulos que coincidan con tu búsqueda'}
                  </h4>
                  <p className="text-xs text-stone-400">
                    {initialChapters.length === 0
                      ? 'Aquí irán apareciendo los comentarios y resúmenes de cada capítulo conforme se estrenen en el Canal de WhatsApp.'
                      : 'Prueba con otro número de capítulo o selecciona «Todas» en las temporadas.'}
                  </p>
                </div>
              </div>
              {initialChapters.length === 0 && (
                <button
                  type="button"
                  onClick={joinWhatsApp}
                  className="px-4 py-2.5 rounded-xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 font-bold text-xs shrink-0 transition"
                >
                  Unirme al Canal de WhatsApp
                </button>
              )}
            </div>
          ) : (
            <ol className="divide-y divide-studio-800 rounded-3xl bg-studio-900/90 border border-studio-700 overflow-hidden">
              {filteredChapters.map(ch => {
                const isOpen = expandedId === ch.id;
                return (
                  <li key={ch.id} className="p-5 sm:px-6 transition hover:bg-studio-800/40 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : ch.id)}
                        className="flex items-start gap-3.5 text-left min-w-0 flex-1"
                      >
                        <span className="w-11 h-11 rounded-2xl bg-studio-950 text-ambar-300 border border-studio-700 font-mono font-bold text-sm flex items-center justify-center shrink-0">
                          {String(ch.chapterNumber).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-studio-950 text-ambar-300 border border-studio-700">
                              {SEASON_NAMES[ch.season] || ch.season}
                            </span>
                            <span className="text-[11px] font-mono text-stone-400">{ch.airDate}</span>
                          </div>
                          <h4 className="font-serif text-lg sm:text-xl font-bold text-marfil">
                            Capítulo {ch.chapterNumber}: {ch.title}
                          </h4>
                        </div>
                      </button>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 pl-14 sm:pl-0">
                        {ch.episodeUrl && (
                          <a
                            href={ch.episodeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-1.5 rounded-xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 text-xs font-bold flex items-center gap-1.5 transition shadow"
                          >
                            <Headphones className="w-3.5 h-3.5" />
                            <span>Escuchar</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : ch.id)}
                          className="px-3 py-1.5 rounded-xl bg-studio-800 hover:bg-studio-700 border border-studio-600 text-xs font-semibold text-marfil flex items-center gap-1 transition"
                        >
                          <span>{isOpen ? 'Ocultar' : 'Leer comentario'}</span>
                          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => shareWhatsApp(ch)}
                          title="Compartir por WhatsApp"
                          className="p-2 rounded-xl bg-whatsapp-500/15 hover:bg-whatsapp-500/25 border border-whatsapp-500/40 text-whatsapp-400 transition"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="pl-0 sm:pl-14 pt-2 space-y-4">
                        <div className="rounded-2xl bg-studio-950/80 border border-studio-800 p-4 sm:p-5 text-sm text-stone-200 leading-relaxed whitespace-pre-line">
                          {ch.synopsis || 'Sin comentario registrado todavía.'}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          {ch.episodeUrl ? (
                            <a
                              href={ch.episodeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-2 rounded-xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 font-bold text-xs flex items-center gap-1.5 transition"
                            >
                              <Headphones className="w-4 h-4" />
                              <span>Escuchar este episodio</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={joinWhatsApp}
                              className="px-4 py-2 rounded-xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 font-bold text-xs flex items-center gap-1.5 transition"
                            >
                              <MessageCircle className="w-4 h-4" />
                              <span>Escuchar este capítulo en el Canal de WhatsApp</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* TEMPORADAS */}
        <section id="temporadas" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-ambar-400">Saga de Varias Temporadas</span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-marfil">Temporadas de Los Once Nombres</h3>
            </div>
            <p className="text-xs sm:text-sm text-stone-400">Emisión diaria a las 5:00 PM · Hora de Guatemala</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <article className="rounded-2xl bg-gradient-to-b from-studio-800/90 to-studio-900 border-2 border-ambar-400/70 p-6 flex flex-col justify-between gap-4 shadow-xl">
              <div className="space-y-3">
                <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-carmesi-500/25 text-carmesi-300 border border-carmesi-500/40 uppercase">
                  Temporada 1 · Estreno 12 Dic
                </span>
                <h4 className="font-serif text-2xl font-bold text-marfil">Palabra de Hombre</h4>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  Cuando un antiguo trato de honor entre familias del campo resurge frente al puente de Tamasulapa, un amor imposible y una herencia en disputa ponen a prueba la lealtad de todo un pueblo.
                </p>
              </div>
              <button
                type="button"
                onClick={joinWhatsApp}
                className="w-full py-2.5 rounded-xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 font-bold text-xs transition flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Recibir capítulos en WhatsApp</span>
              </button>
            </article>

            <article className="rounded-2xl bg-studio-900/90 border border-studio-700 p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold bg-studio-800 text-stone-300 border border-studio-700 uppercase">
                  Temporada 2 · Próximamente
                </span>
                <h4 className="font-serif text-xl font-bold text-marfil">Aguas de Tamasulapa</h4>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Las crecientes del río arrastran cartas que permanecieron ocultas por veinte inviernos. Quienes cruzaron el puente jurando no volver regresan a saldar cuentas del corazón.
                </p>
              </div>
            </article>

            <article className="rounded-2xl bg-studio-900/90 border border-studio-700 p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold bg-studio-800 text-stone-300 border border-studio-700 uppercase">
                  Temporada 3 · En desarrollo
                </span>
                <h4 className="font-serif text-xl font-bold text-marfil">Sombra del Suchitán</h4>
                <p className="text-xs text-stone-400 leading-relaxed">
                  El desenlace de los once nombres originales. Secretos guardados desde la plaza de la Municipalidad hasta las faldas del coloso que vigila el oriente guatemalteco.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* ESTAMPAS MITECAS */}
        <section id="estampas" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-ambar-400">Identidad de Asunción Mita</span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-marfil">Escenarios vivos de nuestra historia</h3>
            </div>
            <p className="text-xs sm:text-sm text-stone-400">Tamasulapa · La Municipalidad · Volcán Suchitán · El Campo Miteco</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { img: '/images/puente-tamasulapa.jpg', tag: 'Tamasulapa', title: 'El Puente de Tamasulapa', desc: 'Testigo de encuentros secretos, despedidas al caer la tarde y promesas juradas sobre las aguas del río.' },
              { img: '/images/municipalidad-asuncion-mita.jpg', tag: 'La Municipalidad', title: 'Plaza y Municipalidad', desc: 'Donde nacen los rumores del pueblo, se firman las escrituras de la discordia y suenan las campanas de las cinco.' },
              { img: '/images/campo-miteco.jpg', tag: 'El Campo', title: 'El Campo Miteco', desc: 'Corredores de madera, fincas ganaderas y caminos de tierra donde el honor de una palabra vale más que cualquier papel.' },
              { img: '/images/volcan-suchitan.jpg', tag: 'Volcán Suchitán', title: 'Al pie del Suchitán', desc: 'El guardián eterno del cielo de oriente que cobija cada capítulo y cada confesión de Los Once Nombres.' },
            ].map(card => (
              <figure key={card.tag} className="photo-card rounded-2xl overflow-hidden bg-studio-900 border border-studio-700 hover:border-ambar-400/70 flex flex-col">
                <div className="relative h-52 overflow-hidden">
                  <img src={card.img} alt={card.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-studio-950/90 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-studio-950/85 text-ambar-300 border border-ambar-400/40">
                    {card.tag}
                  </span>
                </div>
                <figcaption className="p-4 space-y-1.5 flex-1">
                  <h4 className="font-serif text-base font-bold text-marfil">{card.title}</h4>
                  <p className="text-xs text-stone-400 leading-relaxed">{card.desc}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* PORTAL DEL CANAL DE WHATSAPP */}
        <section id="como-escuchar" className="rounded-3xl bg-gradient-to-br from-whatsapp-700/25 via-studio-900 to-studio-900 border border-whatsapp-500/40 p-6 sm:p-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-whatsapp-500/20 border border-whatsapp-500/40 text-xs font-bold text-whatsapp-400 uppercase tracking-wider">
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Portal Oficial del Canal de WhatsApp</span>
              </span>
              <h3 className="font-serif text-3xl sm:text-4xl font-bold text-marfil leading-tight">
                Escucha cada capítulo directo en WhatsApp
              </h3>
              <p className="text-sm sm:text-base text-stone-200 leading-relaxed">
                Gran estreno el <strong className="text-ambar-300">12 de diciembre</strong>. Todos los días a las <strong className="text-ambar-300">5:00 de la tarde, hora de Guatemala</strong>, publicamos el audio del capítulo en nuestro Canal Oficial de WhatsApp, sin registros y con total privacidad.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 min-w-[240px]">
              <button
                type="button"
                onClick={joinWhatsApp}
                className="px-6 py-4 rounded-2xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 font-extrabold text-sm sm:text-base transition flex items-center justify-center gap-2 wa-glow"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Abrir Canal de WhatsApp</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => shareWhatsApp(null)}
                  className="px-3 py-2.5 rounded-xl bg-studio-800 hover:bg-studio-700 border border-studio-600 text-xs font-semibold text-marfil transition flex items-center justify-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5 text-ambar-300" />
                  <span>Compartir</span>
                </button>
                <button
                  type="button"
                  onClick={copyChannelLink}
                  className="px-3 py-2.5 rounded-xl bg-studio-800 hover:bg-studio-700 border border-studio-600 text-xs font-semibold text-marfil transition flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5 text-ambar-300" />
                  <span>Copiar enlace</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer limpio sin enlaces a admin */}
      <footer className="border-t border-studio-800 bg-studio-950 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400">
          <div className="text-center sm:text-left">
            <strong className="font-serif text-marfil text-sm">Los Once Nombres</strong> · Primera Radionovela Miteca · Asunción Mita, Jutiapa, Guatemala.
          </div>
          <span>Emisión diaria 5:00 PM (UTC-6)</span>
        </div>
      </footer>

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-studio-800 border border-ambar-400/60 text-marfil px-4 py-3 rounded-xl shadow-2xl text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-whatsapp-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
}
