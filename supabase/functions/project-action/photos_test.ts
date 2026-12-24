import { equal, rejects } from 'node:assert/strict';
import type { ServiceClient } from '../_shared/http.ts';
import { requirePhoto, uploadPhoto } from './photos.ts';

Deno.test('a photo upload receipt stays on its own side and expires when the slot is replaced', async () => {
  const key = await crypto.subtle.importKey('raw', crypto.getRandomValues(new Uint8Array(32)),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  let id = 'fictional-photo';
  const storage = {
    list: () => Promise.resolve({ data: [], error: null }),
    upload: () => Promise.resolve({ data: { id }, error: null }),
    info: () => Promise.resolve({ data: { id }, error: null }),
  };
  const db = { storage: { from: () => storage } } as unknown as ServiceClient;
  const form = new FormData();
  form.set('photo', new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' }), 'demo.png');
  const request = new Request('https://civic-test.example/project-action?side=djb', { method: 'POST', body: form });
  const upload = await uploadPhoto(db, request, 'demo-visitor', 'djb', key);
  equal(await requirePhoto(db, 'demo-visitor', upload.path, 'djb', key), 'demo-visitor/01');
  await rejects(requirePhoto(db, 'demo-visitor', upload.path, 'citizen', key), /uploaded on this side/);
  await rejects(requirePhoto(db, 'demo-visitor', 'demo-visitor/01', 'djb', key), /uploaded on this side/);
  id = 'replacement-photo';
  await rejects(requirePhoto(db, 'demo-visitor', upload.path, 'djb', key), /uploaded on this side/);
});
