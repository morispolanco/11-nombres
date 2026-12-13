'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export const EXCLUDE_SELF_STORAGE_KEY = 'once_nombres_exclude_self';
export const VISITOR_ID_STORAGE_KEY = 'once_nombres_vid';

function getOrCreateStorageId(storage: Storage, key: string): string {
  try {
    let existing = storage.getItem(key);
    if (!existing) {
      existing =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      storage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `anon-${Date.now().toString(36)}`;
  }
}

function isSelfExcluded(): boolean {
  try {
    return window.localStorage.getItem(EXCLUDE_SELF_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export default function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    if (isSelfExcluded()) return;

    let cancelled = false;
    let visitId = '';
    let accumulatedMs = 0;
    let visibleSince = document.visibilityState === 'visible' ? Date.now() : null;

    const visitorId = getOrCreateStorageId(window.localStorage, VISITOR_ID_STORAGE_KEY);
    const sessionId = getOrCreateStorageId(window.sessionStorage, 'once_nombres_sid');
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source') || '';

    const getElapsedSec = () => {
      const liveMs = visibleSince ? Date.now() - visibleSince : 0;
      return Math.round((accumulatedMs + liveMs) / 1000);
    };

    const sendHeartbeat = (useBeacon = false) => {
      if (!visitId || isSelfExcluded()) return;
      const durationSec = getElapsedSec();
      if (durationSec <= 0) return;

      const payload = JSON.stringify({
        action: 'heartbeat',
        visitId,
        path: pathname,
        durationSec,
      });

      if (useBeacon && typeof navigator !== 'undefined' && navigator.sendBeacon) {
        navigator.sendBeacon('/api/analytics/track', new Blob([payload], { type: 'text/plain' }));
        return;
      }

      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    };

    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'start',
        visitorId,
        sessionId,
        path: pathname,
        referrer: document.referrer || '',
        utmSource,
      }),
    })
      .then(r => r.json())
      .then(data => {
        if (!cancelled && data?.visitId) {
          visitId = data.visitId;
        }
      })
      .catch(() => {});

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (visibleSince) {
          accumulatedMs += Date.now() - visibleSince;
          visibleSince = null;
        }
        sendHeartbeat(true);
      } else {
        visibleSince = Date.now();
      }
    };

    const onPageHide = () => {
      if (visibleSince) {
        accumulatedMs += Date.now() - visibleSince;
        visibleSince = null;
      }
      sendHeartbeat(true);
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat(false);
      }
    }, 20000);

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      onPageHide();
    };
  }, [pathname]);

  return null;
}
