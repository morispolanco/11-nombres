import { NextRequest, NextResponse } from 'next/server';
import { prisma, ensureDatabaseTables } from '@/lib/prisma';
import { isAdminAuthenticated } from '@/lib/auth';

const BOT_REGEX =
  /bot|crawler|spider|slurp|mediapartners|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|headless|lighthouse|pingdom|uptimerobot|vercel/i;

function safeDecode(value: string | null): string {
  if (!value) return '';
  try {
    return decodeURIComponent(value).trim().slice(0, 100);
  } catch {
    return value.trim().slice(0, 100);
  }
}

function parseDevice(ua: string): string {
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) return 'Tableta';
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) return 'Móvil';
  return 'Escritorio';
}

function parseBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\/|opera/i.test(ua)) return 'Opera';
  if (/samsungbrowser/i.test(ua)) return 'Samsung Internet';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/crios|chrome/i.test(ua)) return 'Chrome';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Otro';
}

function normalizeReferrer(rawReferrer: string, utmSource: string, requestHost: string): string {
  const cleanUtm = utmSource.trim().slice(0, 60);
  if (cleanUtm) {
    const lower = cleanUtm.toLowerCase();
    if (lower.includes('whatsapp') || lower === 'wa') return 'WhatsApp';
    if (lower.includes('facebook') || lower === 'fb') return 'Facebook';
    if (lower.includes('instagram') || lower === 'ig') return 'Instagram';
    if (lower.includes('tiktok')) return 'TikTok';
    if (lower.includes('youtube')) return 'YouTube';
    return cleanUtm.charAt(0).toUpperCase() + cleanUtm.slice(1);
  }

  const trimmed = rawReferrer.trim();
  if (!trimmed) return 'Directo';

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || (requestHost && host === requestHost.toLowerCase().replace(/^www\./, ''))) {
      return 'Directo';
    }
    if (host.includes('whatsapp') || host === 'wa.me') return 'WhatsApp';
    if (host.includes('facebook') || host === 'fb.com' || host === 'fb.me') return 'Facebook';
    if (host.includes('instagram')) return 'Instagram';
    if (host.includes('google.')) return 'Google';
    if (host === 't.co' || host.includes('twitter') || host === 'x.com') return 'X / Twitter';
    if (host.includes('youtube') || host === 'youtu.be') return 'YouTube';
    if (host.includes('tiktok')) return 'TikTok';
    if (host.includes('bing.')) return 'Bing';
    return host.slice(0, 80);
  } catch {
    return 'Directo';
  }
}

export async function POST(req: NextRequest) {
  try {
    const ua = req.headers.get('user-agent') || '';
    if (BOT_REGEX.test(ua)) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const rawText = await req.text();
    if (!rawText) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    let body: Record<string, unknown>;
    try {
      body = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const action = typeof body.action === 'string' ? body.action : 'start';
    const path = typeof body.path === 'string' ? body.path.slice(0, 200) : '/';

    if (path.startsWith('/admin') || path.startsWith('/api')) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    await ensureDatabaseTables();

    if (await isAdminAuthenticated()) {
      const setting = await prisma.siteSetting.findUnique({
        where: { key: 'exclude_admin_visits' },
      });
      const excludeAdmin = setting ? setting.value !== 'false' : true;
      if (excludeAdmin) {
        return NextResponse.json({ ok: true, ignored: true });
      }
    }

    if (action === 'heartbeat') {
      const visitId = typeof body.visitId === 'string' ? body.visitId.trim() : '';
      const rawDuration = Number(body.durationSec);
      const durationSec = Number.isFinite(rawDuration)
        ? Math.max(0, Math.min(7200, Math.round(rawDuration)))
        : 0;

      if (!visitId || durationSec <= 0) {
        return NextResponse.json({ ok: true });
      }

      await prisma.pageVisit.updateMany({
        where: { id: visitId, durationSec: { lt: durationSec } },
        data: { durationSec },
      });

      return NextResponse.json({ ok: true });
    }

    const visitorId =
      typeof body.visitorId === 'string' && body.visitorId.trim()
        ? body.visitorId.trim().slice(0, 80)
        : 'anon';
    const sessionId =
      typeof body.sessionId === 'string' ? body.sessionId.trim().slice(0, 80) : '';
    const rawReferrer = typeof body.referrer === 'string' ? body.referrer : '';
    const utmSource = typeof body.utmSource === 'string' ? body.utmSource : '';
    const requestHost = req.headers.get('host')?.split(':')[0] || '';

    const country = safeDecode(req.headers.get('x-vercel-ip-country')).toUpperCase().slice(0, 10);
    const region = safeDecode(req.headers.get('x-vercel-ip-country-region')).slice(0, 80);
    const city = safeDecode(req.headers.get('x-vercel-ip-city')).slice(0, 80);
    const device = parseDevice(ua);
    const browser = parseBrowser(ua);
    const referrer = normalizeReferrer(rawReferrer, utmSource, requestHost);

    const visit = await prisma.pageVisit.create({
      data: {
        visitorId,
        sessionId,
        path,
        referrer,
        country,
        region,
        city,
        device,
        browser,
        durationSec: 0,
      },
      select: { id: true },
    });

    return NextResponse.json({ ok: true, visitId: visit.id });
  } catch (error) {
    console.error('POST /api/analytics/track error:', error);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
