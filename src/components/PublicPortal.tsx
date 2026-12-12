'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  CalendarClock,
  ListMusic,
  Search,
  CheckCircle2,
  Copy,
  MessageCircle,
  Pause,
  Play,
  Radio,
  Share2,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildWhatsAppCaption,
  EpisodeDTO,
  formatDuration,
  SEASON_NAMES,
  UpcomingEpisodePreview,
} from '@/lib/constants';

interface Props {
  initialEpisodes: EpisodeDTO[];
  nextUpcoming: UpcomingEpisodePreview | null;
  waChannelUrl: string;
}

const SPEEDS = [0.85, 1, 1.25, 1.5];

export default function PublicPortal({ initialEpisodes, nextUpcoming, waChannelUrl }: Props) {
  const [indexQuery, setIndexQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [episodes] = useState<EpisodeDTO[]>(initialEpisodes);
  const [seasonFilter, setSeasonFilter] = useState<string>('all');
  const [selectedEpId, setSelectedEpId] = useState<string>(() =>
    initialEpisodes.length ? initialEpisodes[initialEpisodes.length - 1].id : ''
  );

  // Guatemala 5 PM clock
  const [gtClock, setGtClock] = useState('--:--:--');
  const [gtMini, setGtMini] = useState('5 PM GT en --:--');
  const [heroCountdown, setHeroCountdown] = useState('--:--:--');
  const [isLiveWindow, setIsLiveWindow] = useState(false);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);

  // Teaser fallback state
  const [teaserPlaying, setTeaserPlaying] = useState(false);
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

  const currentIndex = useMemo(
    () => episodes.findIndex(e => e.id === selectedEpId),
    [episodes, selectedEpId]
  );
  const currentEp = currentIndex >= 0 ? episodes[currentIndex] : null;

  const filteredEpisodes = useMemo(() => {
    const q = indexQuery.trim().toLowerCase();
    const list = episodes.filter(e => {
      const matchSeason = seasonFilter === 'all' || e.season === seasonFilter;
      const matchQuery =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.synopsis.toLowerCase().includes(q) ||
        String(e.chapterNumber).includes(q);
      return matchSeason && matchQuery;
    });
    return sortOrder === 'desc' ? [...list].reverse() : list;
  }, [episodes, seasonFilter, indexQuery, sortOrder]);

  const selectEpisode = (id: string, autoPlay = false) => {
    setSelectedEpId(id);
    setCurrentTime(0);
    if (autoPlay) {
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.playbackRate = SPEEDS[speedIdx];
          audioRef.current
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
      }, 80);
    } else {
      setIsPlaying(false);
    }
  };

  const toggleTeaser = () => {
    if (teaserPlaying) {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      setTeaserPlaying(false);
      return;
    }
    setTeaserPlaying(true);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(
        'Desde Asunción Mita, Jutiapa, bajo la sombra del Volcán Suchitán y el puente de Tamasulapa, llega la primera radionovela miteca: Once Nombres. Primera temporada: Palabra de Hombre. Gran estreno este 12 de diciembre, y todos los días a las cinco de la tarde, hora de Guatemala, gratis en nuestro canal oficial de WhatsApp.'
      );
      u.lang = 'es-GT';
      u.rate = 0.92;
      u.pitch = 0.88;
      u.onend = () => setTeaserPlaying(false);
      u.onerror = () => setTeaserPlaying(false);
      window.speechSynthesis.speak(u);
    } else {
      setTimeout(() => setTeaserPlaying(false), 3000);
    }
  };

  const togglePlay = () => {
    if (!currentEp) {
      toggleTeaser();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.playbackRate = SPEEDS[speedIdx];
      audio.play().then(() => setIsPlaying(true)).catch(() => showToast('Pulsa de nuevo para iniciar el audio.'));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const skipBy = (delta: number) => {
    const audio = audioRef.current;
    if (!audio || !currentEp) return;
    const maxD = Number.isFinite(audio.duration) ? audio.duration : duration;
    audio.currentTime = Math.max(0, Math.min(maxD || 0, audio.currentTime + delta));
  };

  const cycleSpeed = () => {
    const next = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(next);
    if (audioRef.current) audioRef.current.playbackRate = SPEEDS[next];
  };

  const joinWhatsApp = () => {
    window.open(waChannelUrl, '_blank', 'noopener,noreferrer');
    showToast('Abriendo el Canal Oficial de WhatsApp de Once Nombres...');
  };

  const shareWhatsApp = (ep?: EpisodeDTO | null) => {
    const txt = ep
      ? buildWhatsAppCaption(ep, waChannelUrl)
      : `¡Gran estreno el 12 de diciembre! Escucha "Once Nombres" (Temporada 1: Palabra de Hombre), la primera radionovela miteca. Todos los días a las 5:00 PM hora de Guatemala por el Canal Oficial de WhatsApp: ${waChannelUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
  };

  const copyChannelLink = async () => {
    try {
      await navigator.clipboard.writeText(waChannelUrl);
      showToast('Enlace del canal de WhatsApp copiado.');
    } catch {
      showToast('Copia este enlace: ' + waChannelUrl);
    }
  };

  const playerActive = currentEp ? isPlaying : teaserPlaying;

  return (
    <>
      {/* Header (sin enlaces a admin) */}
      <header className="sticky top-0 z-40 bg-studio-950/95 backdrop-blur-md border-b border-studio-700/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-carmesi-500 to-ambar-500 flex items-center justify-center shadow-lg shrink-0">
              <Radio className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-marfil truncate">
                Once Nombres
              </h1>
              <p className="text-[11px] text-ambar-300/90 uppercase tracking-wider truncate">
                Primera Radionovela Miteca · Asunción Mita
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-sm text-stone-300" aria-label="Secciones">
            <a href="#reproductor-actual" className="hover:text-ambar-300 transition font-semibold text-ambar-300">
              Capítulo actual
            </a>
            <a href="#temporadas" className="hover:text-ambar-300 transition">Temporadas</a>
            <a href="#indice-capitulos" className="hover:text-ambar-300 transition">Índice de capítulos</a>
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-12">
        {/* HERO */}
        <section className="relative rounded-3xl overflow-hidden border border-studio-700 radio-glow">
          <img
            src="/images/volcan-suchitan.jpg"
            alt="Atardecer en Asunción Mita con el Volcán Suchitán y micrófono de radionovela"
            className="w-full h-[470px] sm:h-[500px] object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-studio-950 via-studio-950/85 to-studio-950/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-studio-950 via-transparent to-studio-950/35" />

          <div className="absolute inset-0 p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-carmesi-500/20 border border-carmesi-500/50 text-xs font-semibold text-carmesi-200 tracking-wide">
                <span className="w-2 h-2 rounded-full bg-carmesi-500 on-air-pulse" />
                <span>{isLiveWindow ? 'CAPÍTULO EN EMISIÓN · 5:00 PM GUATEMALA' : 'GRAN ESTRENO · 12 DE DICIEMBRE · 5:00 PM GUATEMALA'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-studio-950/80 border border-ambar-400/40 text-xs text-ambar-300 font-medium">
                Asunción Mita, Jutiapa
              </span>
            </div>

            <div className="max-w-2xl space-y-4">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] text-ambar-400">
                La Primera Radionovela Miteca · Varias Temporadas
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-marfil leading-[1.06]">
                Once Nombres
              </h2>
              <p className="font-serif italic text-xl sm:text-2xl text-ambar-300">
                Temporada 1: «Palabra de Hombre»
              </p>
              <p className="text-sm sm:text-base text-stone-200 leading-relaxed">
                Entre el puente de Tamasulapa, la plaza de la Municipalidad y los potreros al pie del Volcán Suchitán, once nombres guardan un juramento que el tiempo jamás pudo borrar. Gran estreno el 12 de diciembre, y cada tarde a las 5:00 PM hora de Guatemala en nuestro canal oficial de WhatsApp.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={joinWhatsApp}
                  className="px-6 py-3.5 rounded-2xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 font-extrabold text-sm sm:text-base transition flex items-center gap-2 wa-glow"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>Suscribirme gratis en WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={toggleTeaser}
                  className="px-5 py-3.5 rounded-2xl bg-studio-900/90 hover:bg-studio-800 border border-ambar-400/50 text-marfil font-semibold text-sm transition flex items-center gap-2"
                >
                  <Volume2 className="w-4 h-4 text-ambar-400" />
                  <span>{teaserPlaying ? 'Detener avance' : 'Escuchar avance sonoro'}</span>
                </button>
              </div>
            </div>

            <div className="hidden sm:flex items-center justify-between pt-4 border-t border-white/10 text-xs text-stone-300">
              <div className="flex items-center gap-6">
                <span>Gran Estreno: <strong className="text-ambar-300">12 de diciembre</strong></span>
                <span>Emisión: <strong className="text-marfil">Todos los días, 5:00 PM (GT)</strong></span>
                <span>Formato: <strong className="text-whatsapp-400">Canal Oficial de WhatsApp</strong></span>
              </div>
              <span className="font-mono text-ambar-300 font-semibold">{heroCountdown}</span>
            </div>
          </div>
        </section>

        {/* REPRODUCTOR DEL CAPÍTULO ACTUAL */}
        <section id="reproductor-actual" className="rounded-3xl bg-gradient-to-br from-studio-900 via-studio-900 to-carmesi-900/30 border border-ambar-400/40 p-5 sm:p-7 shadow-2xl radio-glow space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-carmesi-500/20 border border-carmesi-500/45 text-xs font-bold text-carmesi-200 uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-carmesi-400 on-air-pulse" />
                <span>
                  {currentEp
                    ? currentIndex === episodes.length - 1
                      ? 'Capítulo Actual · En Emisión'
                      : `Archivo · Capítulo ${currentEp.chapterNumber}`
                    : 'Estreno 12 de diciembre · 5:00 PM GT'}
                </span>
              </span>
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-studio-800 border border-studio-700 text-[11px] font-semibold text-ambar-300">
                {currentEp ? SEASON_NAMES[currentEp.season] || currentEp.season : 'Temporada 1 · Palabra de Hombre'}
              </span>
            </div>

            <select
              value={selectedEpId}
              onChange={e => e.target.value && selectEpisode(e.target.value, false)}
              aria-label="Seleccionar capítulo"
              className="bg-studio-950 border border-studio-700 rounded-xl px-3 py-1.5 text-xs text-stone-200 focus:outline-none focus:border-ambar-400 max-w-[260px]"
            >
              {episodes.length === 0 ? (
                <option value="">Avance oficial · Estreno 12 dic</option>
              ) : (
                episodes.map(ep => (
                  <option key={ep.id} value={ep.id}>
                    {ep.season} · Cap. {ep.chapterNumber}: {ep.title}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-4 relative rounded-2xl overflow-hidden border border-studio-700 h-48 sm:h-52 bg-studio-950">
              <img
                src="/images/puente-tamasulapa.jpg"
                alt="Puente de Tamasulapa en Asunción Mita"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-studio-950 via-studio-950/20 to-transparent" />
              <div className={`${playerActive ? '' : 'eq-paused'} absolute bottom-3 left-3 flex items-end gap-1 h-7 px-2.5 py-1.5 rounded-lg bg-studio-950/80 border border-ambar-400/35`}>
                <span className="eq-bar w-1 h-full bg-ambar-400 rounded-full" style={{ animationDelay: '0s' }} />
                <span className="eq-bar w-1 h-full bg-carmesi-400 rounded-full" style={{ animationDelay: '0.18s' }} />
                <span className="eq-bar w-1 h-full bg-ambar-300 rounded-full" style={{ animationDelay: '0.35s' }} />
                <span className="eq-bar w-1 h-full bg-carmesi-400 rounded-full" style={{ animationDelay: '0.12s' }} />
                <span className="eq-bar w-1 h-full bg-ambar-400 rounded-full" style={{ animationDelay: '0.28s' }} />
              </div>
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-studio-950/85 border border-studio-700 text-[11px] font-mono text-stone-200">
                {currentEp ? `${currentEp.airDate} · ${formatDuration(currentEp.durationSec)}` : '12 dic · 5:00 PM'}
              </span>
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-ambar-400">
                  {currentEp
                    ? `${SEASON_NAMES[currentEp.season] || currentEp.season} · Emisión 5:00 PM GT`
                    : 'Temporada 1 · Palabra de Hombre'}
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-marfil leading-tight">
                  {currentEp
                    ? `Capítulo ${currentEp.chapterNumber}: ${currentEp.title}`
                    : 'Capítulo 1 · Gran Estreno (12 de diciembre)'}
                </h3>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  {currentEp
                    ? currentEp.synopsis || 'Capítulo oficial de Once Nombres, la primera radionovela miteca desde Asunción Mita, Jutiapa.'
                    : 'Primera temporada: Palabra de Hombre · Gran Estreno este 12 de diciembre a las 5:00 PM, hora de Guatemala.'}
                </p>
              </div>

              <audio
                ref={audioRef}
                src={currentEp?.audioUrl}
                preload="metadata"
                onLoadedMetadata={e => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d)) setDuration(d);
                }}
                onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={() => {
                  setIsPlaying(false);
                  if (currentIndex >= 0 && currentIndex < episodes.length - 1) {
                    showToast('Capítulo finalizado. Pasando al siguiente...');
                    selectEpisode(episodes[currentIndex + 1].id, true);
                  } else {
                    showToast('Fin del capítulo. ¡Te esperamos mañana a las 5:00 PM!');
                  }
                }}
              />

              <div className="space-y-1.5">
                <input
                  type="range"
                  min={0}
                  max={duration || currentEp?.durationSec || 100}
                  step={0.1}
                  value={currentTime}
                  onChange={e => {
                    const t = Number(e.target.value);
                    setCurrentTime(t);
                    if (audioRef.current) audioRef.current.currentTime = t;
                  }}
                  aria-label="Progreso del capítulo"
                  className="radio-range w-full h-2 bg-studio-800 rounded-lg cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] font-mono text-stone-400">
                  <span>{formatDuration(currentTime)}</span>
                  <span className="font-sans">{playerActive ? 'Reproduciendo capítulo...' : 'Listo para reproducir'}</span>
                  <span>{formatDuration(duration || currentEp?.durationSec || 0)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIndex <= 0}
                    onClick={() => currentIndex > 0 && selectEpisode(episodes[currentIndex - 1].id, true)}
                    title="Capítulo anterior"
                    className="p-2.5 rounded-xl bg-studio-800 hover:bg-studio-700 border border-studio-700 text-stone-200 transition disabled:opacity-40"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => skipBy(-15)}
                    className="px-2.5 py-2 rounded-xl bg-studio-800 hover:bg-studio-700 border border-studio-700 text-xs font-mono font-bold text-stone-200 transition"
                  >
                    -15s
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="px-5 py-3 rounded-2xl bg-gradient-to-r from-carmesi-500 to-ambar-500 hover:from-carmesi-600 hover:to-ambar-600 text-white font-bold text-sm transition flex items-center gap-2 shadow-lg"
                  >
                    {playerActive ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
                    <span>{playerActive ? 'Pausar' : 'Reproducir'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => skipBy(15)}
                    className="px-2.5 py-2 rounded-xl bg-studio-800 hover:bg-studio-700 border border-studio-700 text-xs font-mono font-bold text-stone-200 transition"
                  >
                    +15s
                  </button>
                  <button
                    type="button"
                    disabled={currentIndex < 0 || currentIndex >= episodes.length - 1}
                    onClick={() => currentIndex >= 0 && currentIndex < episodes.length - 1 && selectEpisode(episodes[currentIndex + 1].id, true)}
                    title="Capítulo siguiente"
                    className="p-2.5 rounded-xl bg-studio-800 hover:bg-studio-700 border border-studio-700 text-stone-200 transition disabled:opacity-40"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    className="px-2.5 py-1.5 rounded-lg bg-studio-950 border border-studio-700 text-xs font-mono font-semibold text-ambar-300 hover:border-ambar-400 transition"
                  >
                    {SPEEDS[speedIdx].toFixed(SPEEDS[speedIdx] % 1 === 0 ? 1 : 2)}x
                  </button>
                  <div className="flex items-center gap-1.5 bg-studio-950 border border-studio-700 rounded-lg px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const nextMuted = !muted;
                        setMuted(nextMuted);
                        if (audioRef.current) audioRef.current.muted = nextMuted;
                      }}
                      className="text-stone-300 hover:text-ambar-300"
                    >
                      {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={e => {
                        const v = Number(e.target.value);
                        setVolume(v);
                        setMuted(v === 0);
                        if (audioRef.current) {
                          audioRef.current.volume = v;
                          audioRef.current.muted = v === 0;
                        }
                      }}
                      aria-label="Volumen"
                      className="radio-range w-16 sm:w-20 h-1.5 cursor-pointer"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => shareWhatsApp(currentEp)}
                    className="px-3 py-1.5 rounded-lg bg-whatsapp-500/15 hover:bg-whatsapp-500/25 border border-whatsapp-500/40 text-xs font-semibold text-whatsapp-400 transition flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Compartir</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TEMPORADAS */}
        <section id="temporadas" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-ambar-400">Saga de Varias Temporadas</span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-marfil">Temporadas de Once Nombres</h3>
            </div>
            <p className="text-xs sm:text-sm text-stone-400">Capítulos diarios de estreno a las 5:00 PM · Hora de Guatemala</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <article className="rounded-2xl bg-gradient-to-b from-studio-800/90 to-studio-900 border-2 border-ambar-400/70 p-6 flex flex-col justify-between gap-4 shadow-xl">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-carmesi-500/25 text-carmesi-300 border border-carmesi-500/40 uppercase">
                    Temporada 1 · Estreno 12 Dic
                  </span>
                  <span className="text-xs text-ambar-300 font-semibold">5:00 PM GT</span>
                </div>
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
              <div className="text-[11px] text-ambar-300/90 font-medium border-t border-studio-800 pt-3">
                Anuncio exclusivo para suscriptores del canal de WhatsApp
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
              <div className="text-[11px] text-ambar-300/90 font-medium border-t border-studio-800 pt-3">
                Gran cierre de la trilogía miteca
              </div>
            </article>
          </div>
        </section>

        {/* ÍNDICE DE CAPÍTULOS (CRECE AUTOMÁTICAMENTE CADA DÍA A LAS 5:00 PM) */}
        <section id="indice-capitulos" className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-ambar-400">
                <ListMusic className="w-3.5 h-3.5" />
                <span>Índice de Capítulos · Actualización Diaria 5:00 PM</span>
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-marfil">
                Índice de capítulos disponibles
              </h3>
              <p className="text-xs text-stone-400">
                {episodes.length === 0
                  ? 'Cada tarde a las 5:00 PM se suma automáticamente el nuevo capítulo al índice.'
                  : `${episodes.length} ${episodes.length === 1 ? 'capítulo disponible' : 'capítulos disponibles'} hasta hoy · El índice crece automáticamente cada día a las 5:00 PM.`}
              </p>
            </div>

            {nextUpcoming && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-ambar-500/10 border border-ambar-400/35 text-xs text-ambar-300">
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>
                  Próximo estreno: <strong>Cap. {nextUpcoming.chapterNumber}</strong> ({nextUpcoming.airDate} · 5:00 PM GT)
                </span>
              </div>
            )}
          </div>

          {/* Season Tabs + Search + Sort */}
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
                  value={indexQuery}
                  onChange={e => setIndexQuery(e.target.value)}
                  placeholder="Buscar capítulo o título..."
                  className="w-full bg-studio-950 border border-studio-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-marfil focus:outline-none focus:border-ambar-400"
                />
              </div>
              <button
                type="button"
                onClick={() => setSortOrder(prev => (prev === 'desc' ? 'asc' : 'desc'))}
                title="Cambiar orden del índice"
                className="px-3 py-1.5 rounded-xl bg-studio-950 border border-studio-700 hover:border-ambar-400 text-xs text-stone-200 flex items-center gap-1.5 shrink-0"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-ambar-300" />
                <span>{sortOrder === 'desc' ? 'Recientes' : 'Cap. 1 → N'}</span>
              </button>
            </div>
          </div>

          {filteredEpisodes.length === 0 ? (
            <div className="rounded-2xl bg-studio-900/90 border border-studio-700 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-ambar-500/15 border border-ambar-400/30 flex items-center justify-center shrink-0">
                  <CalendarClock className="w-6 h-6 text-ambar-300" />
                </div>
                <div>
                  <h4 className="font-serif text-lg font-bold text-marfil">
                    {episodes.length === 0
                      ? 'Gran Estreno · 12 de diciembre a las 5:00 PM (GT)'
                      : 'No hay capítulos que coincidan con tu búsqueda'}
                  </h4>
                  <p className="text-xs text-stone-400">
                    {episodes.length === 0
                      ? 'Los capítulos de Palabra de Hombre se irán sumando automáticamente a este índice cada tarde a las 5:00 PM.'
                      : 'Prueba con otro número de capítulo o selecciona «Todas» en las temporadas.'}
                  </p>
                </div>
              </div>
              {episodes.length === 0 && (
                <button
                  type="button"
                  onClick={joinWhatsApp}
                  className="px-4 py-2.5 rounded-xl bg-whatsapp-500 hover:bg-whatsapp-600 text-studio-950 font-bold text-xs shrink-0 transition"
                >
                  Activar alertas en WhatsApp
                </button>
              )}
            </div>
          ) : (
            <ol className="divide-y divide-studio-800 rounded-3xl bg-studio-900/90 border border-studio-700 overflow-hidden">
              {filteredEpisodes.map(ep => {
                const isSelected = currentEp?.id === ep.id;
                return (
                  <li
                    key={ep.id}
                    className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                      isSelected ? 'bg-carmesi-900/20' : 'hover:bg-studio-800/60'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className={`w-11 h-11 rounded-2xl font-mono font-bold text-sm flex items-center justify-center shrink-0 border ${
                          isSelected
                            ? 'bg-carmesi-500 text-white border-carmesi-400'
                            : 'bg-studio-950 text-ambar-300 border-studio-700'
                        }`}
                      >
                        {String(ep.chapterNumber).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-studio-950 text-ambar-300 border border-studio-700">
                            {SEASON_NAMES[ep.season] || ep.season}
                          </span>
                          <span className="text-[11px] font-mono text-stone-400">
                            {ep.airDate} · {formatDuration(ep.durationSec)}
                          </span>
                          {isSelected && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-carmesi-500/25 text-carmesi-200 border border-carmesi-500/40">
                              {isPlaying ? 'En reproducción' : 'Seleccionado'}
                            </span>
                          )}
                        </div>
                        <h4 className="font-serif text-base sm:text-lg font-bold text-marfil truncate">
                          Capítulo {ep.chapterNumber}: {ep.title}
                        </h4>
                        {ep.synopsis && (
                          <p className="text-xs text-stone-400 line-clamp-2">{ep.synopsis}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-14 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => {
                          selectEpisode(ep.id, true);
                          document
                            .getElementById('reproductor-actual')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-carmesi-500 to-ambar-500 hover:from-carmesi-600 hover:to-ambar-600 text-white font-bold text-xs flex items-center gap-1.5 shadow transition"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Escuchar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => shareWhatsApp(ep)}
                        title="Compartir capítulo por WhatsApp"
                        className="p-2 rounded-xl bg-whatsapp-500/15 hover:bg-whatsapp-500/25 border border-whatsapp-500/40 text-whatsapp-400 transition"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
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
              { img: '/images/volcan-suchitan.jpg', tag: 'Volcán Suchitán', title: 'Al pie del Suchitán', desc: 'El guardián eterno del cielo de oriente que cobija cada capítulo y cada confesión de Once Nombres.' },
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
                No necesitas registrarte: suscríbete directo en WhatsApp
              </h3>
              <p className="text-sm sm:text-base text-stone-200 leading-relaxed">
                Gran estreno el <strong className="text-ambar-300">12 de diciembre</strong>. Desde ese día, puntualmente a las <strong className="text-ambar-300">5:00 de la tarde, hora de Guatemala</strong>, publicamos el capítulo del día en nuestro Canal de WhatsApp. Tu número permanece privado y recibes el audio directo en tu teléfono.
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10">
            {[
              { n: '1', t: 'Toca «Unirme al Canal»', d: 'Se abrirá automáticamente WhatsApp en el canal oficial de Once Nombres.' },
              { n: '2', t: 'Activa la campanita', d: 'Toca «Seguir» y activa las notificaciones para no perderte ni un capítulo.' },
              { n: '3', t: '5:00 PM Hora de Guatemala', d: 'Prepara tu café de la tarde y escucha el capítulo del día desde Asunción Mita o cualquier parte del mundo.' },
            ].map(step => (
              <div key={step.n} className="rounded-2xl bg-studio-950/70 border border-studio-800 p-4 space-y-1.5">
                <div className="w-8 h-8 rounded-full bg-whatsapp-500/20 text-whatsapp-400 font-bold text-sm flex items-center justify-center">
                  {step.n}
                </div>
                <h4 className="font-serif font-bold text-marfil text-base">{step.t}</h4>
                <p className="text-xs text-stone-400">{step.d}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer limpio sin enlaces a admin */}
      <footer className="border-t border-studio-800 bg-studio-950 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400">
          <div className="text-center sm:text-left">
            <strong className="font-serif text-marfil text-sm">Once Nombres</strong> · Primera Radionovela Miteca · Asunción Mita, Jutiapa, Guatemala.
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
