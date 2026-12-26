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
  return knowledge.lowPressureWords.some(phrase => wordIndex(words, phrase) >= 0)
    || knowledge.situations.some(situation => situation.type === 'no_water' && situation.words.length === 0
      && situation.together.every(group => group.some(phrase => wordIndex(words, phrase) >= 0))
      && !situation.exclude.some(phrase => wordIndex(words, phrase) >= 0));
}

function boundaries(phrases: readonly string[]) {
  return new RegExp('(?<![\\p{L}\\p{M}])(?:' + phrases.join('|') + ')(?![\\p{L}\\p{M}])', 'u');
}

const contrast = boundaries(knowledge.inactive.contrast);
const change = boundaries(knowledge.inactive.change);
const inactive = [...knowledge.inactive.resolved, ...knowledge.inactive.past];
const negators = new Set(knowledge.inactive.negators);

function denied(clause: string, phrase: string, at: number) {
  const tokens = clause.split(' ');
  const start = clause.slice(0, at).split(' ').filter(Boolean).length;
  const count = normalize(phrase).split(' ').length;
  // A phrase that explicitly describes a missing part or an undone task is actionable.
  if (normalize(phrase).split(' ').some(word => negators.has(word))) return false;
  const from = Math.max(0, start - 3);
  const to = Math.min(tokens.length, start + count + 3);
  for (let index = from; index < to; index++) {
    const word = tokens[index];
    if (!negators.has(word) || (word === 'no' && index >= start + count)) continue;
    const pending = knowledge.inactive.pendingActions.includes(tokens[index + 1])
      || (['yet', 'been', 'abhi', 'अभी'].includes(tokens[index + 1]) && knowledge.inactive.pendingActions.includes(tokens[index + 2]));
    if (!pending) return true;
  }
  return false;
}

function clauseTopics(words: string) {
  return new Set(knowledge.situations.filter(situation =>
    situation.words.some(phrase => wordIndex(words, phrase) >= 0)
    || (situation.together.length > 0 && situation.together.every(group => group.some(phrase => wordIndex(words, phrase) >= 0))))
    .map(situation => situation.type));
}

function reportClauses(text: string) {
  return text.normalize('NFKC').toLowerCase().split(/[.!?।,;\n]+/u)
    .flatMap(clause => clause.split(contrast))
    .flatMap(clause => {
      const transition = change.exec(clause);
      if (!transition) return [clause];
      const earlier = normalize(clause.slice(0, transition.index));
      const later = normalize(clause.slice(transition.index + transition[0].length));
      const earlierTopics = clauseTopics(earlier);
      const newTopic = earlierTopics.size > 0 && [...clauseTopics(later)].some(type => !earlierTopics.has(type));
      return newTopic || inactive.some(phrase => wordIndex(earlier, phrase) >= 0) ? [earlier, later] : [clause];
    }).map(normalize).filter(Boolean);
}

export function suggestTypes(text: string, clues: Partial<Record<keyof typeof knowledge.clues, unknown>> = {}) {
  const clauses = reportClauses(text);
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
