import { notFound, redirect } from '@tanstack/react-router';

export const desks = { mcd: 'MCD', djb: 'DJB', pwd: 'PWD', inspector: 'Inspector' } as const;
export type Desk = keyof typeof desks;
export type Side = 'citizen' | Desk;
const key = 'citysetu-side';

export function isDesk(value: string): value is Desk {
  return Object.hasOwn(desks, value);
}

export function readSide(): Side | null {
  const value = sessionStorage.getItem(key);
  return value && (value === 'citizen' || isDesk(value)) ? value : null;
}

export function chooseSide(value: Side | null) {
  if (value) sessionStorage.setItem(key, value);
  else sessionStorage.removeItem(key);
}

export function requireCitizen() {
  if (readSide() !== 'citizen') throw redirect({ to: '/', replace: true });
}

export function requireDesk(desk: string) {
  if (!isDesk(desk)) throw notFound();
  if (readSide() !== desk) throw redirect({ to: '/', replace: true });
}
