import { RequestError, type ServiceClient } from '../_shared/http.ts';

const bucket = 'civic-photos';
const maxPhotoBytes = 5 * 1024 * 1024;

function imageExtension(bytes: Uint8Array, mime: string) {
  if (mime === 'image/jpeg' && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpg';
  if (mime === 'image/png' && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)) return 'png';
  if (mime === 'image/webp' && new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF'
    && new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP') return 'webp';
  return null;
}

export async function uploadPhoto(db: ServiceClient, request: Request, visitor: string) {
  if (Number(request.headers.get('content-length')) > maxPhotoBytes + 65536) throw new RequestError(413, 'Photo must be 5 MB or smaller.');
  const form = await request.formData().catch(() => { throw new RequestError(400, 'Send the photo as form data.'); });
  const file = form.get('photo');
  if (!(file instanceof File) || file.size === 0) throw new RequestError(400, 'Choose a photo.');
  if (file.size > maxPhotoBytes) throw new RequestError(413, 'Photo must be 5 MB or smaller.');
  const extension = imageExtension(new Uint8Array(await file.slice(0, 12).arrayBuffer()), file.type);
  if (!extension) throw new RequestError(415, 'Use a JPEG, PNG or WebP image.');
  // There are only 20 legal object names. Storage enforces uniqueness even under concurrent uploads.
  const storage = db.storage.from(bucket);
  const { data: files, error: listError } = await storage.list(visitor, { limit: 20 });
  if (listError) throw listError;
  const occupied = new Set(files.map(item => item.name));
  for (let number = 1; number <= 20; number++) {
    const slot = String(number).padStart(2, '0');
    if (occupied.has(slot)) continue;
    const path = visitor + '/' + slot;
    const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
    if (!error) return { path };
    if (!('status' in error && String(error.status) === '409')
      && !('statusCode' in error && String(error.statusCode) === '409')) throw error;
  }
  throw new RequestError(429, 'You can store up to 20 photos. Reset the demo to clear them.');
}

export async function requirePhoto(db: ServiceClient, visitor: string, path: string) {
  if (!path.startsWith(visitor + '/') || !/^(?:0[1-9]|1[0-9]|20)$/.test(path.slice(visitor.length + 1))) {
    throw new RequestError(400, 'Use a photo uploaded by this visitor.');
  }
  const { data, error } = await db.storage.from(bucket).exists(path);
  if (error || !data) throw new RequestError(400, 'Photo is unavailable.');
}

export async function removePhotos(db: ServiceClient, visitor: string) {
  while (true) {
    const { data, error } = await db.storage.from(bucket).list(visitor, { limit: 100 });
    if (error) throw error;
    if (!data.length) return;
    const removed = await db.storage.from(bucket).remove(data.map(file => visitor + '/' + file.name));
    if (removed.error) throw removed.error;
  }
}
