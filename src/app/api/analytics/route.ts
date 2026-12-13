import { NextRequest, NextResponse } from 'next/server';
import { prisma, ensureDatabaseTables } from '@/lib/prisma';
import { isAdminAuthenticated } from '@/lib/auth';

const regionDisplay = new Intl.DisplayNames(['es'], { type: 'region' });
const EXCLUDE_ADMIN_SETTING_KEY = 'exclude_admin_visits';

function countryLabel(code: string): string {
  if (!code) return 'Desconocido';
  try {
    return regionDisplay.of(code.toUpperCase()) || code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

function toGuatemalaDateKey(date: Date): string {
  const gtMs = date.getTime() - 6 * 60 * 60 * 1000;
  return new Date(gtMs).toISOString().slice(0, 10);
}

function formatDayShort(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const idx = Math.max(0, Math.min(11, Number(month) - 1));
  return `${Number(day)} ${months[idx]}`;
}

function formatGtTimestamp(date: Date): string {
  const gtDate = new Date(date.getTime() - 6 * 60 * 60 * 1000);
  const iso = gtDate.toISOString();
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)} ${iso.slice(11, 16)}`;
}

export async function GET(req: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    await ensureDatabaseTables();

    const range = req.nextUrl.searchParams.get('range') || '30d';
    const now = new Date();
    const todayKey = toGuatemalaDateKey(now);

    let since: Date | undefined;
    if (range === 'today') {
      since = new Date(`${todayKey}T00:00:00-06:00`);
    } else if (range === '7d') {
      since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === '30d') {
      since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const [visits, excludeSetting] = await Promise.all([
      prisma.pageVisit.findMany({
        where: since ? { createdAt: { gte: since } } : undefined,
        orderBy: { createdAt: 'desc' },
        take: 5000,
      }),
      prisma.siteSetting.findUnique({
        where: { key: EXCLUDE_ADMIN_SETTING_KEY },
      }),
    ]);

    const excludeAdminSession = excludeSetting ? excludeSetting.value !== 'false' : true;

    const totalVisits = visits.length;
    const uniqueVisitorSet = new Set<string>();
    let todayVisits = 0;
    let mobileCount = 0;
    let totalDuration = 0;
    let visitsWithDuration = 0;

    const countryMap = new Map<string, number>();
    const cityMap = new Map<string, number>();
    const referrerMap = new Map<string, number>();
    const deviceMap = new Map<string, number>();
    const browserMap = new Map<string, number>();
    const pageMap = new Map<string, { visits: number; durationSum: number; durationCount: number }>();
    const dailyMap = new Map<string, { visits: number; visitors: Set<string> }>();

    const seriesDays = range === '7d' ? 7 : range === 'today' ? 1 : 14;
    for (let i = seriesDays - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = toGuatemalaDateKey(d);
      if (!dailyMap.has(key)) {
        dailyMap.set(key, { visits: 0, visitors: new Set<string>() });
      }
    }

    for (const v of visits) {
      uniqueVisitorSet.add(v.visitorId);
      const dayKey = toGuatemalaDateKey(v.createdAt);
      if (dayKey === todayKey) todayVisits += 1;
      if (v.device === 'Móvil') mobileCount += 1;
      if (v.durationSec > 0) {
        totalDuration += v.durationSec;
        visitsWithDuration += 1;
      }

      const cKey = v.country || 'XX';
      countryMap.set(cKey, (countryMap.get(cKey) || 0) + 1);

      const cityText = v.city
        ? `${v.city}${v.country ? `, ${v.country}` : ''}`
        : v.country
          ? countryLabel(v.country)
          : 'Sin ubicación';
      cityMap.set(cityText, (cityMap.get(cityText) || 0) + 1);

      const ref = v.referrer || 'Directo';
      referrerMap.set(ref, (referrerMap.get(ref) || 0) + 1);

      const dev = v.device || 'Escritorio';
      deviceMap.set(dev, (deviceMap.get(dev) || 0) + 1);

      const brw = v.browser || 'Otro';
      browserMap.set(brw, (browserMap.get(brw) || 0) + 1);

      const pageEntry = pageMap.get(v.path) || { visits: 0, durationSum: 0, durationCount: 0 };
      pageEntry.visits += 1;
      if (v.durationSec > 0) {
        pageEntry.durationSum += v.durationSec;
        pageEntry.durationCount += 1;
      }
      pageMap.set(v.path, pageEntry);

      const dayEntry = dailyMap.get(dayKey);
      if (dayEntry) {
        dayEntry.visits += 1;
        dayEntry.visitors.add(v.visitorId);
      }
    }

    const toSortedBreakdown = (map: Map<string, number>, limit = 8) =>
      Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([label, count]) => ({
          label,
          count,
          percent: totalVisits ? Math.round((count / totalVisits) * 100) : 0,
        }));

    const topCountries = Array.from(countryMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([code, count]) => ({
        code: code === 'XX' ? '' : code,
        label: code === 'XX' ? 'Sin ubicación (local/privado)' : countryLabel(code),
        count,
        percent: totalVisits ? Math.round((count / totalVisits) * 100) : 0,
      }));

    const topPages = Array.from(pageMap.entries())
      .sort((a, b) => b[1].visits - a[1].visits)
      .slice(0, 10)
      .map(([path, stat]) => ({
        path,
        visits: stat.visits,
        avgDurationSec: stat.durationCount ? Math.round(stat.durationSum / stat.durationCount) : 0,
      }));

    const dailySeries = Array.from(dailyMap.entries()).map(([date, stat]) => ({
      date,
      label: formatDayShort(date),
      visits: stat.visits,
      uniqueVisitors: stat.visitors.size,
    }));

    const recentVisits = visits.slice(0, 25).map(v => ({
      id: v.id,
      timestampGt: formatGtTimestamp(v.createdAt),
      location: v.city
        ? `${v.city}${v.country ? `, ${v.country}` : ''}`
        : v.country
          ? countryLabel(v.country)
          : 'Desconocida',
      referrer: v.referrer || 'Directo',
      device: v.device,
      browser: v.browser,
      path: v.path,
      durationSec: v.durationSec,
    }));

    return NextResponse.json({
      range,
      excludeAdminSession,
      summary: {
        totalVisits,
        uniqueVisitors: uniqueVisitorSet.size,
        avgDurationSec: visitsWithDuration ? Math.round(totalDuration / visitsWithDuration) : 0,
        todayVisits,
        mobilePercent: totalVisits ? Math.round((mobileCount / totalVisits) * 100) : 0,
      },
      dailySeries,
      topCountries,
      topCities: toSortedBreakdown(cityMap, 8),
      topReferrers: toSortedBreakdown(referrerMap, 8),
      devices: toSortedBreakdown(deviceMap, 4),
      browsers: toSortedBreakdown(browserMap, 6),
      topPages,
      recentVisits,
    });
  } catch (error) {
    console.error('GET /api/analytics error:', error);
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: `Error cargando analítica: ${msg.slice(0, 180)}` },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    await ensureDatabaseTables();

    const body = await req.json().catch(() => ({}));
    const excludeAdminSession = Boolean(body.excludeAdminSession);

    await prisma.siteSetting.upsert({
      where: { key: EXCLUDE_ADMIN_SETTING_KEY },
      update: { value: excludeAdminSession ? 'true' : 'false' },
      create: { key: EXCLUDE_ADMIN_SETTING_KEY, value: excludeAdminSession ? 'true' : 'false' },
    });

    return NextResponse.json({ ok: true, excludeAdminSession });
  } catch (error) {
    console.error('PATCH /api/analytics error:', error);
    return NextResponse.json({ error: 'No se pudo guardar la preferencia' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    await ensureDatabaseTables();

    const visitorId = req.nextUrl.searchParams.get('visitorId')?.trim();
    if (visitorId) {
      const result = await prisma.pageVisit.deleteMany({
        where: { visitorId },
      });
      return NextResponse.json({ ok: true, deleted: result.count });
    }

    const result = await prisma.pageVisit.deleteMany({});
    return NextResponse.json({ ok: true, deleted: result.count });
  } catch (error) {
    console.error('DELETE /api/analytics error:', error);
    return NextResponse.json({ error: 'No se pudieron eliminar los registros' }, { status: 500 });
  }
}
