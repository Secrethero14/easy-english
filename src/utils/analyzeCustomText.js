import { PHRASE_BANK } from '../data/phraseBank';
import { UNITS } from '../data';

/**
 * Builds a merged vocabulary & phrase lookup map from PHRASE_BANK + all Textbook Units.
 */
export function buildCombinedVocabMap() {
  const map = {};

  for (const u of UNITS) {
    for (const l of u.lessons) {
      if (l.vocab) {
        for (const [k, v] of Object.entries(l.vocab)) {
          map[k.toLowerCase()] = v;
        }
      }
    }
  }

  for (const p of PHRASE_BANK) {
    map[p.key.toLowerCase()] = p;
  }

  return map;
}

/**
 * Detects multi-word Appropriate Prepositions, Phrasal Verbs, and Idioms
 * inside any arbitrary English sentence.
 */
export function detectPhrasesInSentence(sentence) {
  const found = [];
  const lower = sentence.toLowerCase();

  for (const entry of PHRASE_BANK) {
    for (const variant of entry.variants) {
      const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      const match = lower.match(regex);
      if (match) {
        found.push({
          text: variant,
          key: entry.key,
          type: entry.phraseType,
        });
        break;
      }
    }
  }

  return found;
}

/**
 * Provides lightweight, instant grammar-in-context explanations for complex structures
 * in pasted outside text.
 */
export function detectGrammarNote(sentence) {
  const hints = [];

  if (/\b(is|are|was|were|been|being)\s+\w+(ed|en)\s+by\b/i.test(sentence)) {
    hints.push('Passive Voice (কর্মবাচ্য): এখানে কাজটি কে করেছে তার চেয়ে কী কাজ হয়েছে তা বেশি গুরুত্বপূর্ণ।');
  }
  if (/\bused to\s+[a-z]+\b/i.test(sentence)) {
    hints.push('"used to + V1": অতীতের নিয়মিত অভ্যাস বোঝাতে ব্যবহৃত হয়েছে।');
  }
  if (/\bnot only\b.*\bbut also\b/i.test(sentence)) {
    hints.push('"Not only ... but also": দুটি সমজাতীয় বিষয়কে জোর দিয়ে যুক্ত করেছে।');
  }
  if (/\b(although|though|even though)\b/i.test(sentence)) {
    hints.push('Concession Clause ("যদিও ... তবুও"): দুটি বিপরীতধর্মী ধারণা যুক্ত করেছে।');
  }
  if (/\bif\b.*\b(would|could|might)\b/i.test(sentence)) {
    hints.push('Conditional Sentence (2nd/3rd Conditional): কাল্পনিক বা শর্তসাপেক্ষ ফলাফল বোঝাচ্ছে।');
  }

  return hints.length ? hints.join(' ') : null;
}

/**
 * Splits arbitrary pasted text into clean, readable sentences.
 */
export function splitIntoSentences(rawText) {
  const cleaned = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();

  if (!cleaned) return [];

  const blocks = cleaned.split('\n').map((b) => b.trim()).filter(Boolean);
  const sentences = [];

  for (const block of blocks) {
    // Split on sentence-ending punctuation followed by whitespace + capital/quote
    const parts = block.split(/(?<=[.!?])\s+(?=[A-Z0-9"“‘'])/);
    for (const part of parts) {
      const s = part.trim();
      if (s) sentences.push(s);
    }
  }

  return sentences;
}

/**
 * Translates an English sentence to Bangla via free Google Translate endpoint.
 * Falls back gracefully to empty string if offline.
 */
export async function translateSentenceToBn(sentence) {
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=bn&dt=t&q=${encodeURIComponent(sentence)}`
    );
    if (!res.ok) return '';
    const data = await res.json();
    if (Array.isArray(data?.[0])) {
      return data[0].map((chunk) => chunk?.[0] || '').join('').trim();
    }
    return '';
  } catch {
    return '';
  }
}

export async function analyzeCustomText(rawText) {
  const sentences = splitIntoSentences(rawText);
  const translations = await Promise.all(sentences.map((s) => translateSentenceToBn(s)));

  return sentences.map((en, idx) => ({
    id: `custom-${idx + 1}`,
    en,
    bn: translations[idx] || '',
    phrases: detectPhrasesInSentence(en),
    note: detectGrammarNote(en),
  }));
}
