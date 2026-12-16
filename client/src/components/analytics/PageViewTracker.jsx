import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../../api/client';

const SESSION_KEY = 'slfi_analytics_sid';

function getSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return `s_${Date.now().toString(36)}`;
  }
}

/** Sends a lightweight pageview for public storefront routes only. */
export default function PageViewTracker() {
  const location = useLocation();
  const lastKey = useRef('');

  useEffect(() => {
    const path = `${location.pathname}${location.search || ''}`.slice(0, 300);
    if (!path.startsWith('/') || path.startsWith('/admin')) return undefined;

    const key = path;
    if (lastKey.current === key) return undefined;
    lastKey.current = key;

    const timer = window.setTimeout(() => {
      const payload = {
        path: location.pathname.slice(0, 300) || '/',
        title: String(document.title || '').slice(0, 200),
        referrer: String(document.referrer || '').slice(0, 500),
        sessionId: getSessionId(),
      };

      api.post('/analytics/pageview', payload).catch(() => {
        /* analytics must never break browsing */
      });
    }, 400);

    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  return null;
}
