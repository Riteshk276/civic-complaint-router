import catalog from '../data/problem-types.json';

export const problemTypes = catalog;
export const problemName = (id: string) => catalog.find(type => type.id === id)?.name_en ?? 'Something else';

export function suggestTypes(text: string) {
  const words = ' ' + normalize(text) + ' ';
  return catalog.flatMap(type => {
    const matched = [...type.everyday_words, type.name_en, type.name_hi]
      .filter(phrase => words.includes(' ' + normalize(phrase) + ' '))
      .sort((a, b) => b.length - a.length)[0];
    return matched ? [{ ...type, matched }] : [];
  }).sort((a, b) => b.matched.length - a.matched.length || words.indexOf(normalize(a.matched)) - words.indexOf(normalize(b.matched))).slice(0, 3);
}

function normalize(text: string) {
  return text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}
