import { ExperimentSession, StudyConfig, UploadedProblemSet } from './types';
import { formatSessionResultsTxt } from './results-formatter';
import { callApi } from './transport';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Participant data is the one thing that must never be lost, so saves retry with backoff
 * (Apps Script occasionally returns transient errors). Every save sends the whole session,
 * so a failed save is also repaired by the next trial's save.
 */
export async function saveResultsToServer(
  session: ExperimentSession
): Promise<{ ok: boolean; folderUrl?: string; message?: string }> {
  const payload = {
    id: session.id,
    createdAt: session.createdAt,
    completedAt: session.completedAt,
    session,
    txt: formatSessionResultsTxt(session)
  };
  const delays = [0, 1500, 4000];
  let lastErr = '';
  for (const d of delays) {
    if (d) await sleep(d);
    try {
      const res = await callApi<{ folderUrl?: string }>('saveResults', payload);
      return { ok: true, folderUrl: res?.folderUrl };
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  console.warn('Could not save session to storage backend (kept in browser):', lastErr);
  return { ok: false, message: lastErr || 'Storage unreachable' };
}

/** Admin only. Returns a light list (no raw gaze samples) unless full=true. */
export async function fetchSessionsFromServer(full = false): Promise<ExperimentSession[]> {
  try {
    const list = await callApi<ExperimentSession[]>('listSessions', { full });
    return Array.isArray(list) ? list : [];
  } catch (err) {
    console.warn('Could not fetch sessions:', err);
    return [];
  }
}

/** Admin only. Full session including raw gaze samples (needed for heatmaps / replay). */
export async function fetchFullSessionFromServer(id: string): Promise<ExperimentSession | null> {
  try {
    return await callApi<ExperimentSession>('getSession', { id });
  } catch {
    return null;
  }
}

export async function clearSessionsOnServer(): Promise<{ ok: boolean }> {
  try {
    await callApi('clearSessions');
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function deleteSessionsOnServer(ids: string[]): Promise<{ ok: boolean }> {
  try {
    await callApi('deleteSession', { ids });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function fetchNextParticipantId(): Promise<string | null> {
  try {
    const data = await callApi<{ id?: string }>('nextId');
    return typeof data?.id === 'string' ? data.id : null;
  } catch {
    return null;
  }
}

export async function fetchProblemSetsFromServer(): Promise<UploadedProblemSet[]> {
  try {
    const data = await callApi<UploadedProblemSet[]>('getProblemSets');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function saveProblemSetToServer(
  problemSet: UploadedProblemSet
): Promise<{ ok: boolean; set?: UploadedProblemSet; message?: string }> {
  try {
    await callApi('saveProblemSet', { set: problemSet });
    return { ok: true, set: problemSet };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : 'Storage unreachable' };
  }
}

export async function deleteProblemSetFromServer(id: string): Promise<{ ok: boolean }> {
  try {
    await callApi('deleteProblemSet', { id });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function fetchStudyConfigFromServer(): Promise<StudyConfig | null> {
  try {
    const data = await callApi<StudyConfig>('getConfig');
    return data && typeof data === 'object' && Object.keys(data).length > 0 ? data : null;
  } catch {
    return null;
  }
}

export async function saveStudyConfigToServer(cfg: StudyConfig): Promise<{ ok: boolean }> {
  try {
    await callApi('saveConfig', { config: cfg });
    return { ok: true };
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
