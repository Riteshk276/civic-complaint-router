export function todayInDelhi(today = new Date()) {
  return today.toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
}

export function advanceDay(current: string, next: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(next) || next < current) return current;
  const timestamp = Date.parse(next + 'T00:00:00Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === next ? next : current;
}
