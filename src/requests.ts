export class DemoError extends Error {
  readonly expired: boolean;

  constructor(readonly status: number, message: string) {
    super(message);
    this.expired = status === 401 && /visit has expired/i.test(message);
  }
}

export async function responseData<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new DemoError(response.status, body?.error || 'The demo could not complete this request.');
  return body as T;
}

export function errorMessage(error: unknown) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'No internet connection. Reconnect and try again.';
  }
  if (error instanceof DemoError) {
    if (error.expired) return 'This demo visit has ended after seven days. Start a fresh visit to continue.';
    switch (error.status) {
      case 409: return 'The project could not take this action. ' + error.message;
      case 413: return 'This photo or request is too large. Choose a smaller photo or shorten your text.';
      case 415: return 'This image format could not be used. Choose a JPEG, PNG or WebP photo.';
      case 429: return 'A demo limit was reached. ' + error.message;
    }
  }
  const message = error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
    ? error.message : '';
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return 'Could not reach the demo. Check your internet connection and try again.';
  }
  return error instanceof Error ? message : 'Something went wrong. Try again.';
}

export function command<T>(attempt: (id: string) => Promise<T>, makeId: () => string = () => crypto.randomUUID()) {
  const id = makeId();
  let pending: Promise<T> | undefined;
  return () => {
    if (!pending) pending = Promise.resolve().then(() => attempt(id)).catch(error => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}

const saves = new Set<Promise<unknown>>();

export function trackSave<T>(promise: Promise<T>): Promise<T> {
  saves.add(promise);
  void promise.then(() => saves.delete(promise), () => saves.delete(promise));
  return promise;
}

export async function waitForSaves() {
  while (saves.size) await Promise.allSettled([...saves]);
}
