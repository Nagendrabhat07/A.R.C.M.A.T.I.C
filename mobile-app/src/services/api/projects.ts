import type { Project } from '../../types/backend';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://arcmatic.duckdns.org';

export type TokenProvider = string | ((options?: { skipCache?: boolean }) => Promise<string | null>);
export type ProjectsFailureKind = 'session-expired' | 'forbidden' | 'not-found' | 'server' | 'network' | 'timeout' | 'invalid-response' | 'cancelled';

export class ProjectsRequestError extends Error {
  constructor(message: string, readonly kind: ProjectsFailureKind, readonly status?: number) {
    super(message);
    this.name = 'ProjectsRequestError';
  }
}

export interface FetchProjectsOptions {
  signal?: AbortSignal;
  requestTimeoutMs?: number;
  tokenTimeoutMs?: number;
}

const REQUEST_TIMEOUT_MS = 15_000;
const TOKEN_TIMEOUT_MS = 10_000;

function logDevelopmentDiagnostic(event: string, details: Record<string, unknown>) {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    // These diagnostics deliberately contain response shape and status only.
    // Never log Clerk tokens, credentials, project names, or full response bodies.
    // eslint-disable-next-line no-console
    console.info(`[project-sync] ${event}`, details);
  }
}

function sanitizeMessage(value: string): string {
  return value
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/\b(?:pk|sk)_(?:test|live)_[A-Za-z0-9_-]+/gi, '[redacted key]')
    .replace(/\barc_live_[A-Za-z0-9_-]+/gi, '[redacted key]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted token]')
    .slice(0, 240);
}

function describeResponse(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object') return { type: body === null ? 'null' : typeof body };
  const record = body as Record<string, unknown>;
  const shape: Record<string, unknown> = { keys: Object.keys(record).slice(0, 20) };
  if (Array.isArray(record.projects)) {
    shape.projectCount = record.projects.length;
    const first = record.projects[0];
    if (first && typeof first === 'object') shape.firstProjectKeys = Object.keys(first).slice(0, 20);
  }
  if (typeof record.error === 'string') shape.error = sanitizeMessage(record.error);
  return shape;
}

function parseResponse(text: string): unknown {
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { invalidJson: true, bodyLength: text.length };
  }
}

function abortError(): ProjectsRequestError {
  return new ProjectsRequestError('Project request was cancelled.', 'cancelled');
}

function withTimeout<T>(task: Promise<T>, timeoutMs: number, signal: AbortSignal | undefined, timeoutMessage: string): Promise<T> {
  if (signal?.aborted) return Promise.reject(abortError());
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      callback();
    };
    const onAbort = () => finish(() => reject(abortError()));
    const timer = setTimeout(() => finish(() => reject(new ProjectsRequestError(timeoutMessage, 'timeout'))), timeoutMs);
    signal?.addEventListener('abort', onAbort, { once: true });
    task.then((value) => finish(() => resolve(value)), (error: unknown) => finish(() => reject(error)));
  });
}

async function requestProjects(url: string, token: string, options: FetchProjectsOptions) {
  if (options.signal?.aborted) throw abortError();
  const controller = new AbortController();
  const timeoutMs = options.requestTimeoutMs ?? REQUEST_TIMEOUT_MS;
  let timedOut = false;
  const onAbort = () => controller.abort();
  options.signal?.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      signal: controller.signal
    });
    const contentType = response.headers.get('content-type') ?? '';
    const text = await response.text();
    const body = parseResponse(text);
    logDevelopmentDiagnostic('response', {
      url,
      method: 'GET',
      status: response.status,
      contentType,
      response: describeResponse(body)
    });
    return { response, body };
  } catch (error) {
    if (options.signal?.aborted) throw abortError();
    if (timedOut) {
      const timeoutError = new ProjectsRequestError('The projects request timed out. Check your connection and retry.', 'timeout');
      logDevelopmentDiagnostic('error', { url, message: timeoutError.message });
      throw timeoutError;
    }
    const networkError = new ProjectsRequestError(
      `Could not reach the project service: ${sanitizeMessage(error instanceof Error ? error.message : String(error))}`,
      'network'
    );
    logDevelopmentDiagnostic('error', { url, message: networkError.message });
    throw networkError;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onAbort);
  }
}

function errorForStatus(status: number, body: unknown): ProjectsRequestError {
  const serverMessage = body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
    ? sanitizeMessage(body.error)
    : '';
  if (status === 401) return new ProjectsRequestError('Your session expired or is not valid for this service. Sign in again.', 'session-expired', status);
  if (status === 403) return new ProjectsRequestError(serverMessage || 'Your account is not allowed to access these projects.', 'forbidden', status);
  if (status === 404) return new ProjectsRequestError('The project listing endpoint was not found (404).', 'not-found', status);
  if (status >= 500) return new ProjectsRequestError(serverMessage || `The project service failed (${status}). Retry in a moment.`, 'server', status);
  return new ProjectsRequestError(serverMessage || `Projects request failed (${status}).`, 'server', status);
}

export async function fetchProjects(tokenProvider: TokenProvider, options: FetchProjectsOptions = {}): Promise<Project[]> {
  const url = new URL('/api/v1/projects', API_URL).toString();
  logDevelopmentDiagnostic('request', { url, method: 'GET', parameters: 'none' });
  const tokenTimeoutMs = options.tokenTimeoutMs ?? TOKEN_TIMEOUT_MS;
  const getToken = async (skipCache: boolean) => {
    const task = Promise.resolve().then(() => typeof tokenProvider === 'function'
      ? tokenProvider(skipCache ? { skipCache: true } : undefined)
      : tokenProvider);
    try {
      return await withTimeout(task, tokenTimeoutMs, options.signal, 'Authentication token retrieval timed out. Sign in again and retry.');
    } catch (error) {
      if (!(error instanceof ProjectsRequestError && error.kind === 'cancelled')) {
        logDevelopmentDiagnostic('error', { url, message: sanitizeMessage(error instanceof Error ? error.message : String(error)) });
      }
      throw error;
    }
  };

  let token: string | null = await getToken(false);
  if (!token && typeof tokenProvider === 'function') token = await getToken(true);
  if (!token) throw new ProjectsRequestError('No active Clerk session token is available. Sign in again.', 'session-expired', 401);

  let result = await requestProjects(url, token, options);
  if (result.response.status === 401 && typeof tokenProvider === 'function') {
    const refreshedToken = await getToken(true);
    if (refreshedToken) {
      token = refreshedToken;
      result = await requestProjects(url, token, options);
    }
  }

  if (!result.response.ok) {
    const requestError = errorForStatus(result.response.status, result.body);
    logDevelopmentDiagnostic('error', { url, status: result.response.status, message: requestError.message });
    throw requestError;
  }
  if (!result.body || typeof result.body !== 'object' || !('projects' in result.body) || !Array.isArray(result.body.projects)) {
    const invalidResponse = new ProjectsRequestError('The projects response was not in the expected format.', 'invalid-response');
    logDevelopmentDiagnostic('error', { url, message: invalidResponse.message });
    throw invalidResponse;
  }

  // The backend returns all owner-authorized records as { projects: [...] } and
  // currently does not paginate. It deliberately omits API keys from this route.
  return result.body.projects.flatMap((entry): Project[] => {
    if (!entry || typeof entry !== 'object') return [];
    const item = entry as Record<string, unknown>;
    if (typeof item.projectId !== 'string' || !item.projectId.trim() || typeof item.appName !== 'string' || typeof item.createdAt !== 'string') return [];
    return [{ projectId: item.projectId, appName: item.appName, createdAt: item.createdAt }];
  });
}
