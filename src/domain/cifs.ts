type Point = readonly [latitude: number, longitude: number];

export interface RoadWorkRecord {
  id: string;
  street: string;
  /** Fictional geometry ordered in the affected direction of travel. */
  polyline: readonly Point[];
  direction: 'ONE_DIRECTION' | 'BOTH_DIRECTIONS';
  status: 'open' | 'partial' | 'closed';
  startsAt: string;
  endsAt: string;
  closedLanes?: number;
}

function distanceMeters(from: Point, to: Point) {
  const radians = Math.PI / 180;
  const latitude = (to[0] - from[0]) * radians;
  const longitude = (to[1] - from[1]) * radians;
  const chord = Math.sin(latitude / 2) ** 2
    + Math.cos(from[0] * radians) * Math.cos(to[0] * radians) * Math.sin(longitude / 2) ** 2;
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(chord)));
}

function escapeXml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

function delhiTime(value: string) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    throw new Error('Road work needs a start and end time with an offset');
  }
  return new Date(timestamp + 19_800_000).toISOString().slice(0, 19) + '+05:30';
}

export function roadWorkToCifs(records: readonly RoadWorkRecord[], now: Date): string {
  const ids = new Set<string>();
  const lines = ['<!-- Demo: made up, not for navigation, and must not be submitted to a map service. -->', '<incidents>'];

  for (const record of records) {
    if (record.status === 'open') continue;
    const start = delhiTime(record.startsAt);
    const end = delhiTime(record.endsAt);
    if (start >= end) throw new Error('Road work must end after it starts');
    if (Date.parse(end) <= now.getTime()) continue;

    const { id, street, polyline, direction, closedLanes } = record;
    if (!/^[a-z0-9]+$/i.test(id) || ids.has(id)) throw new Error('Road work needs unique alphanumeric IDs');
    ids.add(id);
    if (!street.trim() || /[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u.test(street)) {
      throw new Error('Road work needs a valid street name');
    }
    if (polyline.length < 2 || polyline.some(([lat, lon]) =>
      !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)) {
      throw new Error('Road work needs at least two valid points');
    }
    const points = polyline.map(([lat, lon]) => [Number(lat.toFixed(6)), Number(lon.toFixed(6))] as const);
    const length = points.slice(1).reduce((sum, point, i) => sum + distanceMeters(points[i], point), 0);
    if (distanceMeters(points[0], points[points.length - 1]) < 30 || length > 20_000) {
      throw new Error('Road work needs endpoints at least 30 m apart and a line at most 20 km long');
    }

    const closed = record.status === 'closed';
    const tags = {
      type: closed ? 'ROAD_CLOSED' : 'HAZARD',
      subtype: closed ? 'ROAD_CLOSED_CONSTRUCTION' : 'HAZARD_ON_ROAD_LANE_CLOSED',
      polyline: points.map(point => point.map(value => value.toFixed(6)).join(' ')).join(' '),
      direction,
      street,
      starttime: start,
      endtime: end,
      description: closed ? 'DEMO Road closed for work' : 'DEMO Lane closed for work',
    };

    lines.push(`  <incident id="${id}">`);
    for (const [tag, value] of Object.entries(tags)) lines.push(`    <${tag}>${escapeXml(value)}</${tag}>`);
    if (!closed && direction === 'ONE_DIRECTION' && closedLanes !== undefined) {
      if (!Number.isSafeInteger(closedLanes) || closedLanes < 1) throw new Error('Invalid number of closed lanes');
      lines.push('    <lane_impact>', `      <total_closed_lanes>${closedLanes}</total_closed_lanes>`, '    </lane_impact>');
    }
    lines.push('  </incident>');
  }

  return [...lines, '</incidents>', ''].join('\n');
}
