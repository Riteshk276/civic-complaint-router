import { notFound, redirect } from '@tanstack/react-router';

import { deskActors, isDesk, type Side } from './domain/side-views';

export { deskActors as desks, isDesk, type Side };
const key = 'citysetu-side';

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
