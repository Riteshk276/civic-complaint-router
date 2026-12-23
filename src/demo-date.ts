export function todayInDelhi(today = new Date()) {
  return today.toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
}

export function advanceDay(current: string, next: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(next) || next < current) return current;
  const timestamp = Date.parse(next + 'T00:00:00Z');
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === next ? next : current;
}

const dateKey = 'civic-demo-day';

export function readDemoDay() {
  return advanceDay(todayInDelhi(), localStorage.getItem(dateKey) ?? '');
}

export function writeDemoDay(day: string) {
  localStorage.setItem(dateKey, day);
}

export function resetDemoDay() {
  const day = todayInDelhi();
  writeDemoDay(day);
  return day;
}

export function dateLabel(day: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(day + 'T00:00:00Z'));
}
