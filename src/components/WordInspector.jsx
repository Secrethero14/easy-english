import React from 'react';
import { Volume2, Bookmark, Sparkles, BookOpen, Snail, X } from 'lucide-react';
import { speakText } from '../utils/speech';

export default function WordInspector({
  selectedToken,
  entry,
  loading,
  isBookmarked,
  onToggleBookmark,
  onClose,
}) {
  if (!selectedToken) {
    return (
      <div className="card inspector-card">
        <div className="inspector-empty">
          <BookOpen size={34} style={{ opacity: 0.45, marginBottom: 10 }} />
          <div style={{ fontWeight: 700, fontSize: '1.02rem', marginBottom: 6 }}>
            যেকোনো শব্দ বা ফ্রেজে ক্লিক করুন
          </div>
          <div style={{ fontSize: '0.86rem', lineHeight: 1.6 }}>
            প্যাসেজের যেকোনো শব্দে ক্লিক করলে এই বাক্যের সঠিক অর্থ, উচ্চারণ (IPA ও বাংলা), Synonym ও Antonym দেখাবে।
            <br />
            <br />
            <strong>হলুদ/সোনালি দাগ দেওয়া শব্দগুলো</strong> হলো Appropriate Preposition বা Phrasal Verb—ক্লিক করলে একসাথে পুরো ফ্রেজটির অর্থ দেখাবে।
          </div>
        </div>
      </div>
    );
  }

  const displayWord = entry?.word || selectedToken.display;

  return (
    <div className="card inspector-card">
      <div className="word-head">
        <div>
          <h2 className="word-title">{displayWord}</h2>
          <div className="badge-row">
            {selectedToken.isPhrase && (
              <span className="badge phrase">
                {entry?.phraseType || selectedToken.phraseType || 'Special Phrase'}
              </span>
            )}
            {entry?.pos && <span className="badge pos">{entry.pos}</span>}
            {entry?.root && <span className="badge">Root: {entry.root}</span>}
            {entry?.syllables && <span className="badge">{entry.syllables}</span>}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`icon-btn ${isBookmarked ? 'active' : ''}`}
            onClick={() => onToggleBookmark(selectedToken.key, entry)}
            title="Wordbook-এ সেভ করুন"
          >
            <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
            {isBookmarked ? 'Saved' : 'Save'}
          </button>
          {onClose && (
            <button
              type="button"
              className="icon-btn mobile-close-btn"
              onClick={onClose}
              aria-label="Close word details"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Pronunciation & Audio */}
      <div className="pronounce-box">
        <div>
          {entry?.ipa && <div className="ipa-text">{entry.ipa}</div>}
          <div className="bn-pron">
            {entry?.pronunciationBn
              ? `উচ্চারণ: ${entry.pronunciationBn}`
              : 'উচ্চারণ শুনতে প্লে বাটনে ক্লিক করুন'}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => speakText(displayWord, { rate: 0.72 })}
            title="ধীরে শুনুন (0.72x)"
          >
            <Snail size={14} />
            Slow
          </button>
          <button
            type="button"
            className="icon-btn active"
            onClick={() => speakText(displayWord, { rate: 1.0 })}
            title="স্বাভাবিক গতিতে শুনুন"
          >
            <Volume2 size={15} />
            Listen
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '18px 0', color: 'var(--text-muted)', fontFamily: 'var(--font-bn)' }}>
          অর্থ খোঁজা হচ্ছে...
        </div>
      ) : (
        <>
          {/* Context-first Meaning */}
          <div className="meaning-hero">
            <div className="meaning-label">
              {entry?.isFallback ? 'সাধারণ অভিধান অর্থ' : 'এই বাক্যের সঠিক অর্থ (Context Meaning)'}
            </div>
            <div className="meaning-bn">
              {entry?.contextMeaningBn || 'অর্থ পাওয়া যায়নি (অনলাইনে থাকলে ডিকশনারি থেকে দেখাবে)'}
            </div>
            {entry?.contextMeaningEn && (
              <div className="meaning-en">{entry.contextMeaningEn}</div>
            )}
          </div>

          {/* Teacher's Note for Phrases / Context Nuances */}
          {entry?.teacherNote && (
            <div className="teacher-tip">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Sparkles size={14} /> টিচারের নোট:
              </strong>{' '}
              {entry.teacherNote}
            </div>
          )}

          {/* Synonyms & Antonyms */}
          {entry?.synonyms?.length > 0 && (
            <div className="detail-section">
              <div className="detail-label">সমার্থক শব্দ (Synonyms)</div>
              <div className="chip-list">
                {entry.synonyms.map((s) => (
                  <span key={s} className="chip syn">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {entry?.antonyms?.length > 0 && (
            <div className="detail-section">
              <div className="detail-label">বিপরীত শব্দ (Antonyms)</div>
              <div className="chip-list">
                {entry.antonyms.map((a) => (
                  <span key={a} className="chip ant">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Other Meanings in Different Contexts */}
          {entry?.otherMeanings?.length > 0 && (
            <div className="detail-section">
              <div className="detail-label">অন্যান্য প্রসঙ্গে অর্থ (Other Meanings)</div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  fontSize: '0.85rem',
                  fontFamily: 'var(--font-bn)',
                  color: 'var(--text-muted)',
                  lineHeight: 1.65,
                }}
              >
                {entry.otherMeanings.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
