import catalog from '../data/problem-types.json';

export const problemTypes = catalog;
export const problemName = (id: string) => catalog.find(type => type.id === id)?.name_en ?? 'Something else';

type Signals = {
  words?: readonly string[];
  together?: readonly (readonly string[])[];
};

const road = ['road', 'street', 'lane', 'sadak', 'सड़क', 'गली'];
const drain = ['drain', 'drains', 'nala', 'naala', 'nali', 'naali', 'नाला', 'नाली', 'नाले'];
const sewer = ['sewer', 'sewage', 'sewerage', 'सीवर', 'सीवेज'];
const water = ['water', 'rainwater', 'paani', 'pani', 'पानी'];

const signals: Record<string, Signals> = {
  sewer: {
    words: sewer,
    together: [[...sewer, 'gutter', 'गटर'],
      ['overflow', 'overflowing', 'overflows', 'coming up', 'aa raha', 'bah raha', 'उफान', 'बह रहा']],
  },
  silt: {
    together: [[...drain, ...sewer], ['waste', 'kachra', 'कचरा', 'silt', 'sludge', 'गाद'],
      ['left', 'leftover', 'pile', 'pada', 'padi', 'पड़ा', 'पड़ी', 'ढेर', 'सफाई']],
  },
  storm_drain: {
    together: [drain, ['blocked', 'clogged', 'choked', 'choke', 'band', 'jam', 'jaam', 'jammed', 'बंद', 'जाम', 'चोक']],
  },
  waterlogging: {
    words: ['standing water', 'waterlogging', 'paani bhara', 'pani bhara', 'paani jama', 'pani jama', 'पानी जमा', 'जल जमाव'],
    together: [water, ['standing', 'pooled', 'pooling', 'ponding', 'flooded', 'bhara', 'jama', 'भरा', 'जमा']],
  },
  cover: {
    words: ['manhole lid', 'missing lid', 'missing cover', 'broken cover'],
  },
  water_leak: {
    together: [['pipe', 'pipes', 'pipeline', 'supply line', 'पाइप', 'पाइपलाइन'],
      ['leak', 'leaking', 'burst', 'broken', 'phat', 'फट', 'फटी', 'टूटी', 'रिसाव', 'risav']],
  },
  road_damage: {
    words: ['gadda', 'gadde', 'gaddha', 'gaddhe', 'gadha', 'गड्ढे', 'गड्ढों'],
    together: [road, ['cracked', 'damaged', 'broken', 'टूटी', 'टूटा', 'tooti']],
  },
  road_dug: {
    together: [road, ['dug up', 'excavated', 'trench', 'khod', 'khodkar', 'khodi', 'खोद', 'खोदकर', 'खुदी']],
  },
  garbage: {
    words: ['trash', 'litter', 'kachra', 'kooda', 'kuda', 'कचरा'],
  },
  debris: {
    words: ['malba', 'malbaa', 'rubble', 'broken bricks'],
    together: [['construction', 'building', 'निर्माण', 'बिल्डिंग'],
      ['waste', 'kachra', 'कचरा', 'rubble', 'मलबा', 'debris']],
  },
};

function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

const generalWords = catalog.map(type => ({
  type,
  words: [...type.everyday_words, ...(signals[type.id]?.words ?? [])].filter(word =>
    normalize(word).split(' ').length <= 3 && word !== 'cover' && word !== 'पानी बह रहा'),
}));

export function suggestTypes(text: string) {
  const words = ' ' + normalize(text) + ' ';
  const position = (keyword: string) => words.indexOf(' ' + normalize(keyword) + ' ');
  const match = (options: readonly string[]) => options.find(word => position(word) >= 0);
  return generalWords.flatMap(({ type, words: shortcuts }) => {
    const grouped = signals[type.id]?.together?.map(match);
    const compound = grouped?.every(Boolean) ? grouped[0] : undefined;
    const matched = compound ?? match(shortcuts);
    if (!matched) return [];
    const score = grouped && compound ? grouped.length + (type.id === 'sewer' ? 2 : 1) : 2;
    return [{ ...type, matched, score }];
  }).sort((a, b) => b.score - a.score || position(a.matched) - position(b.matched)).slice(0, 3);
}
