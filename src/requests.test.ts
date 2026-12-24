import { describe, expect, it, vi } from 'vitest';
import { command, DemoError, responseData, trackSave, waitForSaves } from './requests';

describe('confirmed commands', () => {
  it('keeps one ID on retry and ignores simultaneous taps', async () => {
    const makeId = vi.fn(() => 'request-one');
    const attempt = vi.fn<(id: string) => Promise<string>>()
      .mockRejectedValueOnce(new Error('Connection lost')).mockResolvedValueOnce('saved');
    const send = command(attempt, makeId);
    const first = send();
    expect(send()).toBe(first);
    await expect(first).rejects.toThrow('Connection lost');
    await expect(send()).resolves.toBe('saved');
    expect(attempt.mock.calls).toEqual([['request-one'], ['request-one']]);
    expect(makeId).toHaveBeenCalledOnce();
  });
});

describe('expired visits', () => {
  it('offers fresh start for the seven-day expiry response', async () => {
    const response = Response.json({ error: 'This demo visit has expired.' }, { status: 401 });
    await expect(responseData(response)).rejects.toMatchObject({ expired: true, status: 401 });
  });

  it('keeps other 401 responses distinct', async () => {
    const response = Response.json({ error: 'Sign in to use the demo.' }, { status: 401 });
    await expect(responseData(response)).rejects.toEqual(new DemoError(401, 'Sign in to use the demo.'));
  });
});


it('waits for all saves and releases views after a failed save', async () => {
  let resolve!: () => void;
  let reject!: (reason: Error) => void;
  const first = trackSave(new Promise<void>(done => { resolve = done; }));
  const second = trackSave(new Promise<void>((_done, fail) => { reject = fail; }));
  const failed = expect(second).rejects.toThrow('Save failed');
  let finished = false;
  const waiting = waitForSaves().then(() => { finished = true; });
  resolve();
  await first;
  expect(finished).toBe(false);
  reject(new Error('Save failed'));
  await failed;
  await waiting;
  expect(finished).toBe(true);
});
