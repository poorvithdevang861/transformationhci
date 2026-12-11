/**
 * One transport, two backends:
 *
 *  - VITE_DRIVE_API_URL set  -> Google Apps Script web app that stores everything in the
 *                               owner's Google Drive (free; frontend can live on any static host).
 *  - not set                 -> the local Python server (server.py) REST API.
 *
 * Every storage function in api-client.ts / auth-service.ts goes through callApi(), so
 * switching backend is a build-time environment variable and nothing else.
 */
const DRIVE_URL = ((import.meta.env.VITE_DRIVE_API_URL as string | undefined) ?? '').trim();
export const usingDrive = DRIVE_URL.length > 0;

const AUTH_STORAGE_KEY = 'ta_auth_user';

function adminToken(): string | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw).token ?? null) : null;
  } catch {
    return null;
  }
}

export type ApiAction =
  | 'login'
  | 'saveResults'
  | 'listSessions'
  | 'getSession'
  | 'clearSessions'
  | 'deleteSession'
  | 'nextId'
  | 'getProblemSets'
  | 'saveProblemSet'
  | 'deleteProblemSet'
  | 'getConfig'
  | 'saveConfig';

interface LocalRoute {
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
}

function localRoute(action: ApiAction, p: Record<string, any>): LocalRoute {
  switch (action) {
    case 'login': return { method: 'POST', url: '/api/login', body: p };
    case 'saveResults': return { method: 'POST', url: '/api/save-results', body: p };
    case 'listSessions': return { method: 'GET', url: p.full ? '/api/sessions?full=1' : '/api/sessions' };
    case 'getSession': return { method: 'GET', url: `/api/sessions/${encodeURIComponent(p.id)}` };
    case 'clearSessions': return { method: 'POST', url: '/api/clear-sessions', body: {} };
    case 'deleteSession': return { method: 'POST', url: '/api/sessions/delete', body: { ids: p.ids } };
    case 'nextId': return { method: 'GET', url: '/api/next-participant-id' };
    case 'getProblemSets': return { method: 'GET', url: '/api/problem-sets' };
    case 'saveProblemSet': return { method: 'POST', url: '/api/problem-sets', body: p.set };
    case 'deleteProblemSet': return { method: 'POST', url: '/api/problem-sets/delete', body: { id: p.id } };
    case 'getConfig': return { method: 'GET', url: '/api/study-config' };
    case 'saveConfig': return { method: 'POST', url: '/api/study-config', body: p.config };
  }
}

/** Throws on any failure (network, auth, server-side error) with a readable message. */
export async function callApi<T = any>(action: ApiAction, payload: Record<string, any> = {}): Promise<T> {
  const token = adminToken();

  if (usingDrive) {
    // text/plain keeps this a CORS "simple request": Apps Script web apps cannot answer preflights.
    const res = await fetch(DRIVE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, token, ...payload }),
      redirect: 'follow'
    });
    const json = await res.json();
    if (!json || json.ok === false) throw new Error(json?.error || 'Request failed');
    return ('data' in json ? json.data : json) as T;
  }

  const r = localRoute(action, payload);
  const headers: Record<string, string> = {};
  if (r.method === 'POST') headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(r.url, {
    method: r.method,
    headers,
    body: r.body !== undefined ? JSON.stringify(r.body) : undefined
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.ok === false) throw new Error(json?.error || `HTTP ${res.status}`);
  return json as T;
}
