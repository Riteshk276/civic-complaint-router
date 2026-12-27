import { useEffect, useRef, useState } from 'react';
import { useDemo } from './frame';
import { freshVisit } from './backend';
import { command, DemoError, errorMessage, trackSave } from './requests';

export function useResource<T>(key: string, load: () => Promise<T>) {
  const loader = useRef(load);
  useEffect(() => { loader.current = load; });
  const [result, setResult] = useState<{ key: string; data?: T; error?: unknown }>();
  const [version, setVersion] = useState(0);
  const requestKey = key + ':' + version;
  useEffect(() => {
    let active = true;
    void loader.current().then(
      data => { if (active) setResult({ key: requestKey, data }); },
      error => { if (active) setResult({ key: requestKey, error }); },
    );
    return () => { active = false; };
  }, [requestKey]);
  const current = result?.key === requestKey ? result : undefined;
  return { ...current, loading: !current, reload: () => setVersion(value => value + 1) };
}

export function useCommand<T>() {
  const active = useRef<(() => Promise<T>) | null>(null);
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const clear = () => {
    if (running.current) return;
    active.current = null;
    setError(undefined);
  };
  async function run(attempt: (id: string) => Promise<T>, onSuccess: (value: T) => void | Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(undefined);
    active.current ??= command(attempt);
    try {
      const value = await trackSave(active.current());
      active.current = null;
      await onSuccess(value);
    } catch (error) {
      setError(error);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error, clear };
}

export function RemoteError({ error, retry, onFresh = retry, fresh = true }: { error: unknown; retry?: () => void; onFresh?: () => void; fresh?: boolean }) {
  const { resetDay } = useDemo();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<unknown>();
  if (!error) return null;
  const expired = error instanceof DemoError && error.expired;
  return <div className="notice error remote-error" role="alert">
    <p>{errorMessage(error)}</p>
    {fresh && expired && <button type="button" disabled={starting} onClick={async () => {
      setStarting(true);
      setStartError(undefined);
      try {
        await freshVisit();
        resetDay();
        onFresh?.();
      } catch (error) {
        setStartError(error);
      } finally {
        setStarting(false);
      }
    }}>{starting ? 'Starting…' : 'Start a fresh visit'}</button>}
    {retry && !expired && <button type="button" className="quiet" onClick={retry}>Try again</button>}
    {startError instanceof Error && <p>{errorMessage(startError)}</p>}
  </div>;
}

export function LoadingState({ children }: { children: string }) {
  return <p className="card loading-note" role="status">{children}</p>;
}
