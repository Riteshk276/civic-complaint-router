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
