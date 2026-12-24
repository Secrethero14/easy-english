/**
 * Fallback live lookup for general words not explicitly annotated in the lesson's
 * context-first vocabulary map, using free public endpoints when online.
 */
const memoryCache = new Map();

export async function fetchLiveWordFallback(rawWord) {
  const word = rawWord.toLowerCase().replace(/[^a-z'-]/g, '');
  if (!word) return null;

  if (memoryCache.has(word)) {
    return memoryCache.get(word);
  }

  const result = {
    word,
    pos: 'Word',
    ipa: '',
    pronunciationBn: '',
    contextMeaningBn: '',
    contextMeaningEn: '',
    synonyms: [],
    antonyms: [],
    isFallback: true,
  };

  try {
    const [dictRes, transRes, synRes] = await Promise.allSettled([
      fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`),
      fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=bn&dt=t&q=${encodeURIComponent(word)}`
      ),
      fetch(`https://api.datamuse.com/words?rel_syn=${encodeURIComponent(word)}&max=6`),
    ]);

    if (transRes.status === 'fulfilled' && transRes.value.ok) {
      const tData = await transRes.value.json();
      const bn = tData?.[0]?.[0]?.[0];
      if (bn) result.contextMeaningBn = bn;
    }

    if (dictRes.status === 'fulfilled' && dictRes.value.ok) {
      const dData = await dictRes.value.json();
      const entry = dData?.[0];
      if (entry) {
        result.ipa = entry.phonetic || entry.phonetics?.find((p) => p.text)?.text || '';
        const firstMeaning = entry.meanings?.[0];
        if (firstMeaning) {
          result.pos = firstMeaning.partOfSpeech || 'Word';
          result.contextMeaningEn = firstMeaning.definitions?.[0]?.definition || '';
          if (firstMeaning.synonyms?.length) {
            result.synonyms = firstMeaning.synonyms.slice(0, 5);
          }
          if (firstMeaning.antonyms?.length) {
            result.antonyms = firstMeaning.antonyms.slice(0, 5);
          }
        }
      }
    }

    if (!result.synonyms.length && synRes.status === 'fulfilled' && synRes.value.ok) {
      const sData = await synRes.value.json();
      result.synonyms = sData.slice(0, 5).map((item) => item.word);
    }
  } catch {
    // Offline or blocked; return minimal fallback
  }

  memoryCache.set(word, result);
  return result;
}
