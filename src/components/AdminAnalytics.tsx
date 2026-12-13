'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Clock,
  Globe2,
  MapPin,
  MonitorSmartphone,
  RefreshCw,
  Share2,
  ShieldCheck,
  Trash2,
  UserX,
  Users,
} from 'lucide-react';
import {
  EXCLUDE_SELF_STORAGE_KEY,
  VISITOR_ID_STORAGE_KEY,
} from '@/components/AnalyticsTracker';

type BreakdownItem = {
  label: string;
  count: number;
  percent: number;
  code?: string;
};

type AnalyticsData = {
  range: string;
  excludeAdminSession: boolean;
  summary: {
    totalVisits: number;
    uniqueVisitors: number;
    avgDurationSec: number;
    todayVisits: number;
    mobilePercent: number;
  };
  dailySeries: {
    date: string;
    label: string;
    visits: number;
    uniqueVisitors: number;
  }[];
  topCountries: BreakdownItem[];
  topCities: BreakdownItem[];
  topReferrers: BreakdownItem[];
  devices: BreakdownItem[];
  browsers: BreakdownItem[];
  topPages: {
    path: string;
    visits: number;
    avgDurationSec: number;
  }[];
  recentVisits: {
    id: string;
    timestampGt: string;
    location: string;
    referrer: string;
    device: string;
    browser: string;
    path: string;
    durationSec: number;
  }[];
};

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '< 1s';
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

function BreakdownCard({
  title,
  icon,
  items,
  emptyText,
  barClass = 'bg-ambar-400',
}: {
  title: string;
  icon: React.ReactNode;
  items: BreakdownItem[];
  emptyText: string;
  barClass?: string;
}) {
  return (
    <div className="rounded-3xl bg-studio-900 border border-studio-700 p-5 space-y-4">
      <h3 className="font-serif text-lg font-bold text-marfil flex items-center gap-2">
        {icon}
        <span>{title}</span>
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-stone-400 py-4 text-center">{emptyText}</p>
      ) : (
        <div className="space-y-3">
          {items.map(item => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-stone-200 truncate">{item.label}</span>
                <span className="text-stone-400 font-mono shrink-0">
                  {item.count} <span className="text-stone-500">({item.percent}%)</span>
                </span>
              </div>
              <div className="h-2 rounded-full bg-studio-950 overflow-hidden">
                <div
                  className={`h-full rounded-full ${barClass}`}
                  style={{ width: `${Math.max(item.percent, item.count > 0 ? 4 : 0)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminAnalytics({ onNotify }: { onNotify: (msg: string) => void }) {
  const [range, setRange] = useState<'today' | '7d' | '30d' | 'all'>('30d');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const [excludeThisBrowser, setExcludeThisBrowser] = useState(false);
  const [excludeAdminSession, setExcludeAdminSession] = useState(true);
  const [savingExclusion, setSavingExclusion] = useState(false);
  const [purgingOwn, setPurgingOwn] = useState(false);

  useEffect(() => {
    try {
      setExcludeThisBrowser(window.localStorage.getItem(EXCLUDE_SELF_STORAGE_KEY) === '1');
    } catch {
      setExcludeThisBrowser(false);
    }
  }, []);

  const loadAnalytics = useCallback(async (selectedRange: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/analytics?range=${selectedRange}`, { cache: 'no-store' });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload.error || 'No se pudo cargar la analítica.');
      } else {
        setData(payload);
        if (typeof payload.excludeAdminSession === 'boolean') {
          setExcludeAdminSession(payload.excludeAdminSession);
        }
      }
    } catch {
      setError('Error de red al consultar la analítica.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics(range);
  }, [range, loadAnalytics]);

  const toggleExcludeThisBrowser = () => {
    const next = !excludeThisBrowser;
    try {
      if (next) {
        window.localStorage.setItem(EXCLUDE_SELF_STORAGE_KEY, '1');
      } else {
        window.localStorage.removeItem(EXCLUDE_SELF_STORAGE_KEY);
      }
      setExcludeThisBrowser(next);
      onNotify(
        next
          ? 'Este navegador quedó excluido de la analítica (incluso al cerrar sesión).'
          : 'Este navegador volverá a contarse en la analítica.'
      );
    } catch {
      onNotify('No se pudo guardar la preferencia en este navegador.');
    }
  };

  const toggleExcludeAdminSession = async () => {
    const next = !excludeAdminSession;
    setSavingExclusion(true);
    try {
      const res = await fetch('/api/analytics', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ excludeAdminSession: next }),
      });
      if (res.ok) {
        setExcludeAdminSession(next);
        onNotify(
          next
            ? 'Las visitas con sesión de administrador abierta no se contarán.'
            : 'Ahora sí se contarán las visitas con sesión de administrador abierta.'
        );
      } else {
        onNotify('No se pudo actualizar la preferencia.');
      }
    } finally {
      setSavingExclusion(false);
    }
  };

  const handlePurgeOwnVisits = async () => {
    let myVisitorId = '';
    try {
      myVisitorId = window.localStorage.getItem(VISITOR_ID_STORAGE_KEY) || '';
    } catch {
      myVisitorId = '';
    }
    if (!myVisitorId) {
      onNotify('Este navegador aún no tiene visitas previas registradas.');
      return;
    }

    setPurgingOwn(true);
    try {
      const res = await fetch(`/api/analytics?visitorId=${encodeURIComponent(myVisitorId)}`, {
        method: 'DELETE',
      });
      const payload = await res.json().catch(() => ({}));
      if (res.ok) {
        const count = Number(payload.deleted || 0);
        onNotify(
          count > 0
            ? `Se eliminaron ${count} visita(s) previas de este navegador.`
            : 'No había visitas previas de este navegador en el registro.'
        );
        loadAnalytics(range);
      } else {
        onNotify('No se pudieron eliminar tus visitas previas.');
      }
    } finally {
      setPurgingOwn(false);
    }
  };

  const handleReset = async () => {
    const res = await fetch('/api/analytics', { method: 'DELETE' });
    if (res.ok) {
      setConfirmReset(false);
      onNotify('Registros de analítica reiniciados.');
      loadAnalytics(range);
    } else {
      onNotify('No se pudieron reiniciar los registros.');
    }
  };

  const maxDailyVisits = data
    ? Math.max(1, ...data.dailySeries.map(d => d.visits))
    : 1;

  return (
    <div className="space-y-6">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-studio-900 border border-studio-700 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'today', label: 'Hoy' },
              { id: '7d', label: '7 días' },
              { id: '30d', label: '30 días' },
              { id: 'all', label: 'Todo' },
            ] as const
          ).map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                range === opt.id
                  ? 'bg-ambar-500 text-studio-950'
                  : 'bg-studio-950 text-stone-300 border border-studio-700 hover:border-ambar-400/50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadAnalytics(range)}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-studio-800 hover:bg-studio-700 border border-studio-600 text-xs text-stone-200 flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-ambar-300 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1.5 rounded-xl bg-carmesi-600 text-xs font-bold text-white"
              >
                Confirmar borrado
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1.5 rounded-xl bg-studio-800 text-xs text-stone-300"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="px-3 py-1.5 rounded-xl bg-studio-950 hover:bg-carmesi-900/40 border border-studio-700 text-xs text-carmesi-300 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reiniciar todo</span>
            </button>
          )}
        </div>
      </div>

      {/* Self-exclusion bar */}
      <div className="rounded-2xl bg-studio-900 border border-studio-700 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-ambar-500/15 border border-ambar-400/30 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-4 h-4 text-ambar-300" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-marfil">Exclusión de visitas propias</h3>
            <p className="text-[11px] text-stone-400 mt-0.5">
              Evita que tus propias pruebas en el portal alteren las estadísticas de audiencia.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={toggleExcludeThisBrowser}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-2 ${
              excludeThisBrowser
                ? 'bg-whatsapp-500/15 border-whatsapp-500/50 text-whatsapp-400'
                : 'bg-studio-950 border-studio-700 text-stone-300 hover:border-ambar-400/50'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                excludeThisBrowser ? 'bg-whatsapp-400' : 'bg-stone-500'
              }`}
            />
            <span>Excluir este navegador: {excludeThisBrowser ? 'Sí' : 'No'}</span>
          </button>

          <button
            type="button"
            onClick={toggleExcludeAdminSession}
            disabled={savingExclusion}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-2 disabled:opacity-60 ${
              excludeAdminSession
                ? 'bg-whatsapp-500/15 border-whatsapp-500/50 text-whatsapp-400'
                : 'bg-studio-950 border-studio-700 text-stone-300 hover:border-ambar-400/50'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                excludeAdminSession ? 'bg-whatsapp-400' : 'bg-stone-500'
              }`}
            />
            <span>Ignorar sesión admin: {excludeAdminSession ? 'Sí' : 'No'}</span>
          </button>

          <button
            type="button"
            onClick={handlePurgeOwnVisits}
            disabled={purgingOwn}
            className="px-3 py-2 rounded-xl bg-studio-800 hover:bg-studio-700 border border-studio-600 text-xs text-stone-200 flex items-center gap-1.5 disabled:opacity-50"
          >
            <UserX className="w-3.5 h-3.5 text-ambar-300" />
            <span>{purgingOwn ? 'Limpiando...' : 'Borrar mis visitas previas'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-carmesi-900/40 border border-carmesi-500/50 p-4 text-xs text-carmesi-200">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-3xl bg-studio-900 border border-studio-700 p-12 text-center text-xs text-stone-400">
          Cargando métricas de visitantes...
        </div>
      ) : data ? (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-2xl bg-studio-900 border border-studio-700 p-4">
              <p className="text-[11px] uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-ambar-400" />
                <span>Visitas</span>
              </p>
              <p className="font-serif text-2xl font-bold text-marfil mt-1">
                {data.summary.totalVisits}
              </p>
            </div>

            <div className="rounded-2xl bg-studio-900 border border-studio-700 p-4">
              <p className="text-[11px] uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-whatsapp-400" />
                <span>Visitantes únicos</span>
              </p>
              <p className="font-serif text-2xl font-bold text-whatsapp-400 mt-1">
                {data.summary.uniqueVisitors}
              </p>
            </div>

            <div className="rounded-2xl bg-studio-900 border border-studio-700 p-4">
              <p className="text-[11px] uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-ambar-300" />
                <span>Tiempo promedio</span>
              </p>
              <p className="font-serif text-2xl font-bold text-ambar-300 mt-1">
                {formatDuration(data.summary.avgDurationSec)}
              </p>
            </div>

            <div className="rounded-2xl bg-studio-900 border border-studio-700 p-4">
              <p className="text-[11px] uppercase tracking-wider text-stone-400">Hoy (hora GT)</p>
              <p className="font-serif text-2xl font-bold text-marfil mt-1">
                {data.summary.todayVisits}
              </p>
            </div>

            <div className="rounded-2xl bg-studio-900 border border-studio-700 p-4 col-span-2 lg:col-span-1">
              <p className="text-[11px] uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
                <MonitorSmartphone className="w-3.5 h-3.5 text-carmesi-300" />
                <span>Desde móvil</span>
              </p>
              <p className="font-serif text-2xl font-bold text-marfil mt-1">
                {data.summary.mobilePercent}%
              </p>
            </div>
          </div>

          {/* Daily Visits Chart */}
          <div className="rounded-3xl bg-studio-900 border border-studio-700 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-bold text-marfil flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-ambar-400" />
                <span>Actividad diaria</span>
              </h3>
              <span className="text-[11px] text-stone-400">Hora de Guatemala (UTC-6)</span>
            </div>

            <div className="flex items-end gap-2 overflow-x-auto h-40 pt-4 pb-1">
              {data.dailySeries.map(day => {
                const heightPct = Math.round((day.visits / maxDailyVisits) * 100);
                return (
                  <div
                    key={day.date}
                    title={`${day.label}: ${day.visits} visitas (${day.uniqueVisitors} únicos)`}
                    className="flex-1 min-w-[38px] flex flex-col items-center justify-end h-full gap-1.5 group"
                  >
                    <span className="text-[10px] font-mono text-stone-400 group-hover:text-ambar-300">
                      {day.visits > 0 ? day.visits : ''}
                    </span>
                    <div className="w-full max-w-[28px] bg-studio-950 rounded-t-lg h-24 flex items-end overflow-hidden border border-studio-800">
                      <div
                        className="w-full bg-gradient-to-t from-carmesi-500 to-ambar-400 rounded-t-md transition-all"
                        style={{ height: `${day.visits > 0 ? Math.max(heightPct, 8) : 0}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-stone-400 truncate max-w-full">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Breakdowns Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <BreakdownCard
              title="Procedencia por país"
              icon={<Globe2 className="w-5 h-5 text-ambar-400" />}
              items={data.topCountries}
              emptyText="Aún no hay visitas registradas."
              barClass="bg-ambar-400"
            />
            <BreakdownCard
              title="Ciudades principales"
              icon={<MapPin className="w-5 h-5 text-carmesi-400" />}
              items={data.topCities}
              emptyText="Las ciudades aparecerán automáticamente en Vercel."
              barClass="bg-carmesi-400"
            />
            <BreakdownCard
              title="Origen del tráfico"
              icon={<Share2 className="w-5 h-5 text-whatsapp-400" />}
              items={data.topReferrers}
              emptyText="Aún no hay orígenes registrados."
              barClass="bg-whatsapp-400"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <BreakdownCard
                title="Dispositivos"
                icon={<MonitorSmartphone className="w-4 h-4 text-ambar-400" />}
                items={data.devices}
                emptyText="Sin datos."
                barClass="bg-ambar-400"
              />
              <BreakdownCard
                title="Navegadores"
                icon={<Globe2 className="w-4 h-4 text-stone-300" />}
                items={data.browsers}
                emptyText="Sin datos."
                barClass="bg-stone-400"
              />
            </div>
          </div>

          {/* Top Pages */}
          <div className="rounded-3xl bg-studio-900 border border-studio-700 p-5 space-y-3">
            <h3 className="font-serif text-lg font-bold text-marfil">Páginas y tiempo promedio</h3>
            {data.topPages.length === 0 ? (
              <p className="text-xs text-stone-400">Sin páginas registradas en este período.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-studio-700 text-stone-400">
                      <th className="py-2 pr-4 font-semibold">Página</th>
                      <th className="py-2 px-4 font-semibold">Visitas</th>
                      <th className="py-2 pl-4 font-semibold">Tiempo promedio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-studio-800">
                    {data.topPages.map(p => (
                      <tr key={p.path} className="text-stone-200">
                        <td className="py-2.5 pr-4 font-mono text-ambar-300">{p.path}</td>
                        <td className="py-2.5 px-4 font-mono">{p.visits}</td>
                        <td className="py-2.5 pl-4 font-mono text-stone-300">
                          {formatDuration(p.avgDurationSec)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Visits Log */}
          <div className="rounded-3xl bg-studio-900 border border-studio-700 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-bold text-marfil">Últimas visitas</h3>
              <span className="text-[11px] text-stone-400">Máximo 25 registros recientes</span>
            </div>
            {data.recentVisits.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center">
                Aún no hay visitas registradas. Abre el portal público para ver el primer registro aquí.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-studio-700 text-stone-400">
                      <th className="py-2 pr-3 font-semibold">Fecha (GT)</th>
                      <th className="py-2 px-3 font-semibold">Procedencia</th>
                      <th className="py-2 px-3 font-semibold">Origen</th>
                      <th className="py-2 px-3 font-semibold">Dispositivo</th>
                      <th className="py-2 px-3 font-semibold">Página</th>
                      <th className="py-2 pl-3 font-semibold text-right">Tiempo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-studio-800">
                    {data.recentVisits.map(v => (
                      <tr key={v.id} className="text-stone-300 hover:bg-studio-950/60">
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap">{v.timestampGt}</td>
                        <td className="py-2.5 px-3">{v.location}</td>
                        <td className="py-2.5 px-3 text-whatsapp-400">{v.referrer}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {v.device} · {v.browser}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-ambar-300">{v.path}</td>
                        <td className="py-2.5 pl-3 font-mono text-right whitespace-nowrap">
                          {formatDuration(v.durationSec)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
