import boundary from '../../../data/delhi-boundary.json' with { type: 'json' };
import { wardForPin } from '../../../src/domain/ownership.ts';

export interface Pin { lat: number; lon: number }
export type Coverage = 'inside' | 'outside' | 'unknown';

const border = boundary.coordinates;
const edgeBufferMeters = 500;

export function parsePin(input: unknown): Pin | null {
  if (!input || typeof input !== 'object' || !('lat' in input) || !('lon' in input)) return null;
  const { lat, lon } = input;
  return typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon)
    && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

function ringPosition(pin: Pin, ring: number[][]): { inside: boolean; near: boolean } {
  let inside = false;
  let near = false;
  const longitudeMeters = 111_320 * Math.cos(pin.lat * Math.PI / 180);
  for (let index = 1; index < ring.length; index++) {
    const [lonA, latA] = ring[index - 1];
    const [lonB, latB] = ring[index];
    if ((latA > pin.lat) !== (latB > pin.lat)
      && pin.lon < lonA + (lonB - lonA) * (pin.lat - latA) / (latB - latA)) inside = !inside;

    const x = (lonA - pin.lon) * longitudeMeters;
    const y = (latA - pin.lat) * 111_320;
    const dx = (lonB - lonA) * longitudeMeters;
    const dy = (latB - latA) * 111_320;
    const length = dx * dx + dy * dy;
    const position = length ? Math.max(0, Math.min(1, -(x * dx + y * dy) / length)) : 0;
    if (Math.hypot(x + position * dx, y + position * dy) < edgeBufferMeters) near = true;
  }
  return { inside, near };
}

export function locate(pin: Pin | null, confirmed: boolean): { coverage: Coverage; ward: ReturnType<typeof wardForPin> } {
  if (!pin) return { coverage: 'unknown', ward: null };
  const rings = border.map(ring => ringPosition(pin, ring));
  const inside = rings[0].inside && !rings.slice(1).some(ring => ring.inside);
  const coverage = !confirmed && rings.some(ring => ring.near) ? 'unknown' : inside ? 'inside' : 'outside';
  return { coverage, ward: wardForPin(pin.lon, coverage) };
}

export function roundPin(pin: Pin | null): Pin | null {
  if (!pin) return null;
  return { lat: Math.round(pin.lat * 1000) / 1000, lon: Math.round(pin.lon * 1000) / 1000 };
}
