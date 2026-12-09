import { ExperimentSession, StudyConfig, UploadedProblemSet } from './types';
import { formatSessionResultsTxt } from './results-formatter';

export async function saveResultsToServer(session: ExperimentSession): Promise<{ ok: boolean; message?: string }> {
  try {
    const txt = formatSessionResultsTxt(session);
    const res = await fetch('/api/save-results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: session.id,
        createdAt: session.createdAt,
        completedAt: session.completedAt,
        session,
        txt
      })
    });
    return await res.json();
  } catch (err) {
    console.warn('Backend server not reachable (results saved in browser localStorage):', err);
    return { ok: false, message: 'Server unreachable' };
  }
}

export async function fetchSessionsFromServer(): Promise<ExperimentSession[]> {
  try {
    const res = await fetch('/api/sessions');
    if (!res.ok) return [];
    return await res.json();
  } catch (err) {
    console.warn('Backend server not reachable for session fetch:', err);
    return [];
  }
}

export async function fetchProblemSetsFromServer(): Promise<UploadedProblemSet[]> {
  try {
    const res = await fetch('/api/problem-sets');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.warn('Backend server not reachable for problem sets fetch:', err);
    return [];
  }
}

export async function saveProblemSetToServer(
  problemSet: UploadedProblemSet
): Promise<{ ok: boolean; set?: UploadedProblemSet; message?: string }> {
  try {
    const res = await fetch('/api/problem-sets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(problemSet)
    });
    return await res.json();
  } catch (err) {
    console.warn('Backend server not reachable (problem set saved in browser localStorage):', err);
    return { ok: false, message: 'Server unreachable' };
  }
}

export async function deleteProblemSetFromServer(id: string): Promise<{ ok: boolean }> {
  try {
    const res = await fetch('/api/problem-sets/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    return await res.json();
  } catch (err) {
    console.warn('Backend server not reachable for problem set delete:', err);
    return { ok: false };
  }
}

export async function fetchStudyConfigFromServer(): Promise<StudyConfig | null> {
  try {
    const res = await fetch('/api/study-config');
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === 'object' && Object.keys(data).length > 0 ? data : null;
  } catch {
    return null;
  }
}

export async function saveStudyConfigToServer(cfg: StudyConfig): Promise<{ ok: boolean }> {
  try {
    const res = await fetch('/api/study-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cfg)
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
