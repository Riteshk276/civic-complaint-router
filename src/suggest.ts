import knowledge from '../data/sorting-knowledge.json' with { type: 'json' };

export const problemTypes = knowledge.types;
const handled = new Map(problemTypes.map(type => [type.id, type]));
const notHandled = new Map(Object.entries(knowledge.notHandled).map(([id, info]) => [id, { id, ...info }]));

export const problemName = (id: string) => (handled.get(id) ?? notHandled.get(id))?.name_en ?? 'Something else';

function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

function wordIndex(text: string, phrase: string) {
  return (' ' + text + ' ').indexOf(' ' + normalize(phrase) + ' ');
}

export function reportsLowPressure(text: string) {
  const words = normalize(text);
  return knowledge.lowPressureWords.some(phrase => wordIndex(words, phrase) >= 0);
}

const contrast = new RegExp('(?<![\\p{L}\\p{M}])(?:' + knowledge.inactive.contrast.join('|') + ')(?![\\p{L}\\p{M}])', 'u');
const inactive = [...knowledge.inactive.resolved, ...knowledge.inactive.past];

function denied(clause: string, phrase: string, at: number) {
  const before = clause.slice(0, at).split(' ').filter(Boolean).slice(-3).join(' ');
  const after = clause.slice(at + normalize(phrase).length).trim();
  return knowledge.inactive.negators.some(word => wordIndex(before, word) >= 0
    || after === word || (word !== 'no' && after.startsWith(word + ' ')));
}

export function suggestTypes(text: string, clues: Partial<Record<keyof typeof knowledge.clues, unknown>> = {}) {
  const clauses = text.normalize('NFKC').toLowerCase().split(/[.!?।,;\n]+/u)
    .flatMap(clause => clause.split(contrast)).map(normalize).filter(Boolean);
  const matches = knowledge.situations.flatMap(situation => {
    if (situation.when && !Object.entries(situation.when).every(([key, value]) =>
      clues[key as keyof typeof knowledge.clues] === value)) return [];
    const type = handled.get(situation.type) ?? notHandled.get(situation.type);
    if (!type) return [];
    const hits = clauses.flatMap((clause, index) => {
      if ([...situation.exclude, ...inactive].some(phrase => wordIndex(clause, phrase) >= 0)) return [];
      const find = (choices: readonly string[]) => choices.flatMap(phrase => {
        const at = wordIndex(clause, phrase);
        return at >= 0 && !denied(clause, phrase, at) ? [{ phrase, at }] : [];
      });
      const words = find(situation.words).sort((a, b) => b.phrase.length - a.phrase.length || a.at - b.at);
      const groups = situation.together.map(find);
      const compound = groups.length > 0 && groups.every(group => group.length > 0) ? groups[0][0] : undefined;
      const hit = compound ?? words[0];
      if (!hit) return [];
      const score = compound ? groups.length + 2 + (situation.compoundBonus ?? 0) : normalize(hit.phrase).includes(' ') ? 3 : 2;
      return [{ ...type, matched: hit.phrase, score, index, at: hit.at }];
    }).sort((a, b) => b.score - a.score);
    return hits.slice(0, 1);
  });
  const ordered = matches.sort((a, b) => b.score - a.score || a.index - b.index || a.at - b.at);
  const seen = new Set<string>();
  return ordered.filter(match => {
    if (seen.has(match.id)) return false;
    seen.add(match.id);
    return true;
  }).slice(0, 3);
}
