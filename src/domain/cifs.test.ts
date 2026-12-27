import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import sample from '../../data/demo-road-work.json';
import { roadWorkToCifs, type RoadWorkRecord } from './cifs';

const now = new Date('2026-12-27T12:00:00+05:30');
const records = sample.map(record => ({
  ...record,
  status: record.status as RoadWorkRecord["status"],
  direction: record.direction as RoadWorkRecord["direction"],
  polyline: record.polyline.map(([lat, lon]) => [lat, lon] as const),
}));
const [road, lane] = records;

describe('fictional CIFS feed', () => {
  it('matches the static sample and the documented road and lane fields', () => {
    const xml = roadWorkToCifs(records, now);
    expect(xml).toBe(readFileSync('public/road-work.xml', 'utf8'));
    expect(xml).toMatch(/^<!-- Demo: made up, not for navigation, and must not be submitted to a map service\. -->/);
    const [full, partial] = xml.match(/<incident id="[^"]+">[\s\S]+?<\/incident>/g)!;
    expect(full).toContain('<type>ROAD_CLOSED</type>\n    <subtype>ROAD_CLOSED_CONSTRUCTION</subtype>');
    expect(full).toContain('<direction>BOTH_DIRECTIONS</direction>');
    expect(full).not.toContain('lane_impact');
    expect(partial).toContain('<type>HAZARD</type>\n    <subtype>HAZARD_ON_ROAD_LANE_CLOSED</subtype>');
    expect(partial).toContain('<total_closed_lanes>1</total_closed_lanes>');
    expect(partial).toContain('<direction>ONE_DIRECTION</direction>');
    expect(partial).toContain('<polyline>28.601200 77.203200 28.601800 77.203220 28.602400 77.203240</polyline>');
    expect(xml.match(/<endtime>2027-02-28T18:00:00\+05:30<\/endtime>/g)).toHaveLength(2);
    for (const [, description] of xml.matchAll(/<description>(.*?)<\/description>/g)) {
      expect(description).toMatch(/^DEMO/);
      expect(description.length).toBeLessThan(40);
    }
  });

  it('omits open and expired work, including at its exact end', () => {
    expect(roadWorkToCifs([{ ...road, status: 'open' }, { ...lane, endsAt: now.toISOString() }], now))
      .not.toContain('<incident id=');
  });

  it('escapes street names and omits lane counts for both directions', () => {
    const xml = roadWorkToCifs([{ ...lane, street: 'Demo & <Road> "B\'s"', direction: 'BOTH_DIRECTIONS' }], now);
    expect(xml).toContain('<street>Demo &amp; &lt;Road&gt; &quot;B&apos;s&quot;</street>');
    expect(xml).not.toContain('lane_impact');
  });

  it('keeps the supplied ID when work is extended and rejects duplicates', () => {
    expect(roadWorkToCifs([{ ...road, endsAt: '2027-02-28T21:00:00Z' }], now)).toContain(`id="${road.id}"`);
    expect(() => roadWorkToCifs([road, road], now)).toThrow('unique');
  });

  it.each([
    [[28.6, 77.2]],
    [[28.6, 77.2], [28.60001, 77.2]],
    [[28.6, 77.2], [28.8, 77.2], [28.601, 77.2]],
  ] as RoadWorkRecord['polyline'][])('rejects an invalid or out-of-range polyline %#', (...polyline) => {
    expect(() => roadWorkToCifs([{ ...road, polyline }], now)).toThrow(/points|endpoints/);
  });

  it('requires an end time and converts timestamps to Delhi time', () => {
    expect(() => roadWorkToCifs([{ ...road, endsAt: '' }], now)).toThrow('end time');
    expect(roadWorkToCifs([{ ...road, startsAt: '2026-12-27T03:30:00Z' }], now))
      .toContain('<starttime>2026-12-27T09:00:00+05:30</starttime>');
  });

  it('exports only road work fields even if extra fields are supplied', () => {
    const extra = {
      ...road, pin: [28.777777, 77.888888], words: 'fictional report words', photo: 'demo-photo.jpg',
      answers: { clue: 'fictional answer' }, staff: 'Demo Engineer', note: 'fictional note', link: '/shared/demo',
    };
    expect(roadWorkToCifs([extra], now)).toBe(roadWorkToCifs([road], now));
  });
});
