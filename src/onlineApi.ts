
let csrf = '';
export const isGuestMode = typeof location !== 'undefined' && new URLSearchParams(location.search).get('guest') === '1';

export class ApiError extends Error {
  public status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function api<T>(
  path: string,
  body?: unknown,
  options?: {signal?: AbortSignal}
): Promise<T> {
  const write = body !== undefined;

  if (write && !csrf) {
    const result = await api<{ csrf: string }>('/csrf',undefined,options);
    csrf = result.csrf;
  }

  const guestPath = /^\/(lessons\/\d+\/(pages|presence|moderation|hint-ticket)|pages\/\d+)(\?.*)?$/.test(path);
  if (isGuestMode && !guestPath && !path.startsWith('/guest/') && path !== '/csrf') throw new ApiError(403,'Guest access is limited to this board.');
  const res = await fetch('/lb' + (isGuestMode && guestPath ? '/guest' : '') + path, {
    method: write ? 'POST' : 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    signal: options?.signal,

    headers: {
      Accept: 'application/json',
      ...(write
        ? {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': csrf,
          }
        : {}),
    },

    ...(write
      ? { body: JSON.stringify(body) }
      : {}),
  });

  const data = await res.json().catch(() => {
    throw new ApiError(
      502,
      'Backend unavailable or returned a non-JSON response.'
    );
  });

  if (!res.ok) {
    if (res.status === 419 || res.status === 401) {
      csrf = '';
    }

    throw new ApiError(
      res.status,
      data.message ?? `HTTP ${res.status}`
    );
  }

  if (data.csrf) {
    csrf = data.csrf;
  }

  return data as T;
}

export function clearCsrf() {
  csrf = '';
}

export function sceneKey(raw: string): string {
  const s = JSON.parse(raw);

  const sort = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(sort)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.entries(v)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([k, x]) => [k, sort(x)])
          )
        : v;

  return JSON.stringify(
    sort({
      elements: s.elements,
      files: s.files,
      appState: {
        viewBackgroundColor:
          s.appState?.viewBackgroundColor ?? '#ffffff',
      },
    })
  );
}
