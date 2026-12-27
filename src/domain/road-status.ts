export type RoadStatus = 'open' | 'partial' | 'closed';
export type RoadAnswer = { status: RoadStatus; endsAt?: string };
export type RoadWorkStart = RoadAnswer & { startedAt: string };
export type RoadClosure = { status: Exclude<RoadStatus, 'open'>; endsAt: string };

export function recordRoadStart(answer: RoadAnswer, now: Date): RoadWorkStart | string {
  const startedAt = now.toISOString();
  if (answer.status === 'open') return { status: 'open', startedAt };
  const end = answer.endsAt ?? '';
  const time = Date.parse(end);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}\+05:30$/.test(end)
    || !Number.isFinite(time) || new Date(time + 19_800_000).toISOString().slice(0, 16) !== end.slice(0, 16)
    || time <= now.getTime() || time - now.getTime() > 30 * 86_400_000) {
    return 'Choose a Delhi end time after the work starts and within 30 days.';
  }
  return { status: answer.status, startedAt, endsAt: new Date(time).toISOString() };
}
