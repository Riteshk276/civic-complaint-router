import { useEffect, useRef, useState } from 'react';
import { backend } from './backend';

async function shrinkPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image tools are unavailable.');
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('Image could not be saved.')), 'image/jpeg', 0.75));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function usePhotoUpload() {
  const uploaded = useRef<{ blob: Blob; path: string } | null>(null);
  return async (photo: Blob) => {
    if (uploaded.current?.blob === photo) return uploaded.current.path;
    const path = await backend.upload(photo);
    uploaded.current = { blob: photo, path };
    return path;
  };
}

export function PhotoPicker({ value, onChange, onBusy, required = false, label }: {
  value: Blob | null;
  onChange: (photo: Blob | null) => void;
  onBusy: (busy: boolean) => void;
  required?: boolean;
  label?: string;
}) {
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!value) return;
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);
  return <div className="stack">
    <label>
      {label ?? (required ? 'Completion photo' : 'Photo (optional)')}
      <input ref={field} type="file" accept="image/*" disabled={processing} onChange={async event => {
        const file = event.target.files?.[0];
        if (!file) return;
        setError('');
        setProcessing(true);
        onBusy(true);
        onChange(null);
        try {
          onChange(await shrinkPhoto(file));
        } catch {
          setError('This photo could not be opened. Choose a JPEG, PNG or WebP photo.');
          if (field.current) field.current.value = '';
        } finally {
          setProcessing(false);
          onBusy(false);
        }
      }} />
    </label>
    <p className="small muted">Keep faces, number plates and personal details out of the photo.</p>
    {processing && <p role="status">Preparing photo…</p>}
    {error && <p role="alert">{error}</p>}
    {value && preview && <div className="stack">
      <img className="photo" src={preview} alt="Selected photo preview" />
      <button type="button" className="quiet" onClick={() => {
        onChange(null);
        if (field.current) field.current.value = '';
      }}>Remove photo</button>
    </div>}
  </div>;
}
