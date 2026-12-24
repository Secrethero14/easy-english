/**
 * Splits an English sentence into clickable word tokens and multi-word phrase spans
 * (Appropriate Prepositions, Phrasal Verbs, Idioms) without losing punctuation.
 */
export function tokenizeLine(enText, phrases = []) {
  if (!enText) return [];

  // Build non-overlapping phrase match ranges (case-insensitive, whole-word boundaries)
  const ranges = [];
  for (const p of phrases) {
    if (!p?.text) continue;
    const escaped = p.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    let match;
    while ((match = regex.exec(enText)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      const overlaps = ranges.some((r) => !(end <= r.start || start >= r.end));
      if (!overlaps) {
        ranges.push({
          start,
          end,
          key: p.key || p.text.toLowerCase(),
          phraseType: p.type || 'Special Phrase',
          matchedText: match[0],
        });
      }
    }
  }

  ranges.sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = 0;

  for (const r of ranges) {
    if (r.start > cursor) {
      segments.push({ kind: 'plain', text: enText.slice(cursor, r.start) });
    }
    segments.push({
      kind: 'phrase',
      text: r.matchedText,
      key: r.key,
      phraseType: r.phraseType,
    });
    cursor = r.end;
  }
  if (cursor < enText.length) {
    segments.push({ kind: 'plain', text: enText.slice(cursor) });
  }

  // Convert plain segments into whitespace + word tokens with leading/trailing punctuation
  const tokens = [];
  let idx = 0;

  for (const seg of segments) {
    if (seg.kind === 'phrase') {
      tokens.push({
        id: `tok-${idx++}`,
        kind: 'phrase',
        text: seg.text,
        key: seg.key,
        phraseType: seg.phraseType,
      });
      continue;
    }

    const parts = seg.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        tokens.push({ id: `sp-${idx++}`, kind: 'space', text: part });
        continue;
      }

      // Separate leading/trailing punctuation while keeping internal apostrophes/hyphens
      const m = part.match(/^([^A-Za-z0-9]*)([A-Za-z0-9'’-]+)([^A-Za-z0-9]*)$/);
      if (!m) {
        tokens.push({ id: `punc-${idx++}`, kind: 'space', text: part });
        continue;
      }

      const [, lead, word, trail] = m;
      if (lead) tokens.push({ id: `lead-${idx++}`, kind: 'space', text: lead });
      tokens.push({
        id: `tok-${idx++}`,
        kind: 'word',
        text: word,
        cleanWord: word.toLowerCase().replace(/’/g, "'"),
      });
      if (trail) tokens.push({ id: `trail-${idx++}`, kind: 'space', text: trail });
    }
  }

  return tokens;
}
