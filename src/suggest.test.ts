import practice from './suggest.practice.json';
import knowledge from '../data/sorting-knowledge.json';
import { describe, expect, it } from 'vitest';
import { suggestTypes } from './suggest';

describe('deterministic type suggestion', () => {
  it('recognises Hindi and describes the matched words', () => {
    expect(suggestTypes('सड़क पर गाद है')[0]).toMatchObject({ id: 'silt', matched: 'गाद' });
  });

  it('prioritises a specific phrase and keeps at most two alternatives', () => {
    expect(suggestTypes('construction waste, garbage, sewer and pothole').map(item => item.id))
      .toEqual(['debris', 'garbage', 'sewer']);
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

it.each([
  ['nala jaam hai', 'storm_drain'],
  ['malba pada hai', 'debris'],
  ['gutter overflow', 'sewer'],
  ['sadak par bahut gadde hain', 'road_damage'],
  ['kachra pada hai', 'garbage'],
  ['sadak par paani bhara hai', 'waterlogging'],
  ['sadak khod kar chhod di', 'road_dug'],
  ['सड़क पर गड्ढे हैं', 'road_damage'],
  ['Dirty water that smells of sewage is coming up from the drain on our colony road.', 'sewer'],
])('matches key words in %s', (text, expected) => {
  expect(suggestTypes(text)[0]?.id).toBe(expected);
});

it('keeps equally strong matches tied', () => {
  const matches = suggestTypes('Potholes and rubbish by the crossing');
  expect(matches.map(item => item.id)).toEqual(['road_damage', 'garbage']);
  expect(matches[0].score).toBe(matches[1].score);
});

it.each([
  ['Sewerage keeps bubbling beside the steps.', 'sewer'],
  ['They left a pile of sludge after clearing the drain.', 'silt'],
  ['Naali choked beside the school gate.', 'storm_drain'],
  ['Rainwater is pooling near the gate.', 'waterlogging'],
  ['मैनहोल के ऊपर का ढक्कन गायब है।', 'cover'],
  ['The supply line burst outside the kiosk.', 'water_leak'],
  ['Gaddhe near the bus stop are getting deeper.', 'road_damage'],
  ['The lane was excavated beside the crossing and left open.', 'road_dug'],
  ['Nobody picked up the trash near the market.', 'garbage'],
  ['A heap of broken bricks is blocking the walkway.', 'debris'],
])('classifies new wording: %s', (text, expected) => {
  const matches = suggestTypes(text);
  expect(matches[0]?.id).toBe(expected);
  expect(matches[0].score).toBeGreaterThan(matches[1]?.score ?? 0);
});

it.each(['naali band hai', 'nala choke ho gaya'])('recognises %s as a blocked drain', text => {
  expect(suggestTypes(text)[0]?.id).toBe('storm_drain');
});


describe('practice sorting', () => {
  it.each(knowledge.types)('covers English, Hindi and Hinglish wording for $id', ({ id }) => {
    const situation = knowledge.situations.find(item => item.type === id && !item.when);
    expect(new Set(situation?.words).size).toBeGreaterThanOrEqual(15);
    expect(situation?.words.some(word => /\p{Script=Devanagari}/u.test(word))).toBe(true);
  });

  it.each([
    ['The sewer is fine but garbage is not collected.', 'garbage'],
    ['Sewer theek hai lekin yahaan kooda nahi uthaya.', 'garbage'],
    ['Pehle potholes the lekin ab naali band hai.', 'storm_drain'],
    ['There is no sewage here, but the pavement has a broken footpath.', 'footpath'],
    ['Dirty water from the tap next to the stairs.', 'dirty_tap_water'],
    ['Nal me paani nahi aur nal sukh gaya.', 'no_water'],
    ['सार्वजनिक शौचालय गंदा है।', 'dirty_toilet'],
    ['Gali ki light band near the bend.', 'street_light'],
    ['A dead cat is lying by the doorway.', 'dead_animal'],
    ['Garbage beside a drain that works.', 'garbage'],
    ['Rain drain is blocked by garbage at the bend.', 'storm_drain'],
    ['The road was dug up by DJB and left open.', 'road_dug'],
    ['An electric wire is hanging. There is a power cut.', 'electricity'],
  ])('matches %s', (words, type) => {
    expect(suggestTypes(words)[0]?.id).toBe(type);
  });

  it('uses a matching clue with the citizen’s words', () => {
    expect(suggestTypes('The water stinks.')).toEqual([]);
    expect(suggestTypes('The water stinks, it is smelly.', { water_place: 'tap', water_source: 'sewage' })[0]?.id)
      .toBe('dirty_tap_water');
  });
});

it.each([
  ['Street light is not working', 'street_light'],
  ['Pothole not repaired since last year', 'road_damage'],
  ['गड्ढा नहीं भरा गया', 'road_damage'],
  ['Road was not repaired after digging', 'road_dug'],
  ['There is no manhole cover', 'cover'],
  ['The bins have not been emptied for days', 'garbage'],
  ['Sewer is not overflowing but there is a pothole', 'road_damage'],
  ['The old pothole was fixed, now garbage is lying there', 'garbage'],
  ['The old pothole has been repaired now garbage is lying there', 'garbage'],
  ['The sewer is fine but garbage is not collected', 'garbage'],
  ['The drain is not blocked', undefined],
  ['Kachra nahi hai, naali band hai', 'storm_drain'],
  ['No sewage now garbage is lying there', 'garbage'],
  ['Kachra nahi hai ab naali band padi hai', 'storm_drain'],
  ['Pehle gadda tha, ab theek hai', undefined],
])('practice: %s', (words, type) => {
  expect(suggestTypes(words).map(item => item.id)).toEqual(type ? [type] : []);
});


it.each(Object.entries(practice).flatMap(([type, sentences]) => sentences.map(words => [type, words])))(
  'practice varied wording for %s: %s', (type, words) => {
    const matches = suggestTypes(words);
    expect(matches.filter(item => item.score === matches[0].score).map(item => item.id)).toContain(type);
  },
);

it.each(['road', 'water', 'light', 'pipe', 'traffic', 'सड़क', 'पानी', 'paip'])('practice broad word %s stays unclear', words => {
  expect(suggestTypes(words)).toEqual([]);
});

it.each([
  ['A broken street light', 'street_light'],
  ['The road next to the park is badly broken', 'road_damage'],
])('does not match a partial name in %s', (text, type) => {
  expect(suggestTypes(text).map(item => item.id)).toEqual([type]);
});
