import { API_URL, type TokenProvider } from './projects';
import { mapTelemetry, mapThreat } from '../../features/threats/eventMapping';
import type { TelemetryUpdate, ThreatRecord } from '../../types/backend';

export type ProjectMonitoringSnapshot = {
  telemetry: TelemetryUpdate[];
  threats: ThreatRecord[];
};

export class MonitoringRequestError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = 'MonitoringRequestError';
  }
}

const tokenWithTimeout = async (provider: TokenProvider, skipCache = false) => {
  const tokenTask = Promise.resolve().then(() => typeof provider === 'function'
    ? provider(skipCache ? { skipCache: true } : undefined)
    : provider);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const token = await Promise.race([
    tokenTask,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new MonitoringRequestError('Authentication token retrieval timed out.')), 10_000);
    })
  ]).finally(() => { if (timer) clearTimeout(timer); });
  if (!token) throw new MonitoringRequestError('Your Clerk session has expired. Sign in again.', 401);
  return token;
};

export async function fetchProjectMonitoring(
  projectId: string,
  tokenProvider: TokenProvider,
  options: { signal?: AbortSignal; limit?: number } = {}
): Promise<ProjectMonitoringSnapshot> {
  const limit = Math.max(1, Math.min(Math.floor(options.limit ?? 50), 100));
  const url = new URL(`/api/v1/projects/${encodeURIComponent(projectId)}/telemetry`, API_URL);
  url.searchParams.set('limit', String(limit));

  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (options.signal?.aborted) throw new MonitoringRequestError('Monitoring request was cancelled.');
    const token = await tokenWithTimeout(tokenProvider, attempt > 0);
    const controller = new AbortController();
    const abort = () => controller.abort();
    options.signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: controller.signal
      });
      const body: unknown = await response.json().catch(() => null);
      if (response.status === 401 && attempt === 0 && typeof tokenProvider === 'function') continue;
      if (!response.ok) {
        const message = response.status === 401
          ? 'Your Clerk session expired. Sign in again.'
          : response.status === 403 || response.status === 404
            ? 'You do not have access to this project.'
            : response.status >= 500
              ? 'The monitoring service is temporarily unavailable.'
              : `Could not load project monitoring data (${response.status}).`;
        throw new MonitoringRequestError(message, response.status);
      }
      if (!body || typeof body !== 'object' || !('projectId' in body) || body.projectId !== projectId || !('telemetry' in body) || !Array.isArray(body.telemetry)) {
        throw new MonitoringRequestError('The monitoring service returned an unexpected response.');
      }
      const telemetry = body.telemetry.flatMap((entry): TelemetryUpdate[] => {
        const normalized = entry && typeof entry === 'object' && !Array.isArray(entry)
          ? { ...(entry as Record<string, unknown>), app_id: (entry as Record<string, unknown>).app_id ?? projectId }
          : entry;
        const mapped = mapTelemetry(normalized);
        return mapped && mapped.app_id === projectId ? [mapped] : [];
      });
      const threats = body.telemetry.flatMap((entry): ThreatRecord[] => {
        if (!entry || typeof entry !== 'object' || !('analysis' in entry)) return [];
        const source = entry as Record<string, unknown>;
        const analysis = source.analysis;
        if (!analysis || typeof analysis !== 'object' || Array.isArray(analysis)) return [];
        const threat = mapThreat({ ...analysis, app_id: projectId, timestamp: source.timestamp });
        return threat ? [threat] : [];
      });
      return { telemetry, threats };
    } catch (error) {
      if (options.signal?.aborted) throw new MonitoringRequestError('Monitoring request was cancelled.');
      if (error instanceof MonitoringRequestError) throw error;
      if (controller.signal.aborted) throw new MonitoringRequestError('The monitoring request timed out. Check your connection and retry.');
      throw new MonitoringRequestError('Could not reach the monitoring service. Check your connection and retry.');
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', abort);
    }
  }
  throw new MonitoringRequestError('Your Clerk session expired. Sign in again.', 401);
}
