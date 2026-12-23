import { describe, expect, it } from 'vitest';
import { suggestTypes } from './suggest';

describe('deterministic type suggestion', () => {
  it('recognises Hindi and describes the matched words', () => {
    expect(suggestTypes('सड़क पर गाद है')[0]).toMatchObject({ id: 'silt', matched: 'गाद' });
  });

  it('prioritises a specific phrase and keeps at most two alternatives', () => {
    expect(suggestTypes('construction waste, garbage, sewer and pothole').map(item => item.id))
      .toEqual(['debris', 'garbage', 'road_damage']);
  });

  it('matches mixed words and does not match parts of English words', () => {
    expect(suggestTypes('Road में POTHOLE मिला')[0]?.id).toBe('road_damage');
    expect(suggestTypes('covering a parade')).toEqual([]);
    expect(suggestTypes('something unusual')).toEqual([]);
  });
});

it.each([
  ['dug out sewage waste left on the road', 'silt'],
  ['nali ka kachra sadak par pada hai', 'silt'],
  ['gutter ka paani sadak par aa raha hai', 'sewer'],
  ['potholes on the main road', 'road_damage'],
  ['sadak par gadda', 'road_damage'],
  ['kooda nahi uthaya', 'garbage'],
  ['water is standing on the road after rain', 'waterlogging'],
  ['the drain is blocked', 'storm_drain'],
  ['सड़क खोद कर छोड़ दी', 'road_dug'],
  ['the drain is blocked and clearly a blocked or overflowing sewer', 'sewer'],
])('suggests the right type for %s', (text, expected) => {
  expect(suggestTypes(text)[0]?.id).toBe(expected);
});
