import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Volume2,
  Mic,
  MicOff,
  Bookmark,
  Sun,
  Moon,
  ScrollText,
  Languages,
  Gauge,
  Lightbulb,
  Square,
  CheckCircle2,
  Sparkles,
  ClipboardPaste,
  Trash2,
  GraduationCap,
} from 'lucide-react';
import { UNITS } from './data';
import { CLASS2_UNITS } from './data/class2';
import TokenizedText from './components/TokenizedText';
import WordInspector from './components/WordInspector';
import WordbookModal from './components/WordbookModal';
import { fetchLiveWordFallback } from './utils/liveLookup';
import { speakText, stopSpeaking, isMicSupported, startMicCheck } from './utils/speech';
import { analyzeCustomText, buildCombinedVocabMap } from './utils/analyzeCustomText';

const SAMPLE_POSTS = [
  {
    label: 'Sample: LinkedIn Post',
    text: `Many fresh graduates give up too early because they cannot figure out how to deal with rejection. In the long run, your success depends on how well you cope with challenges and keep up with new skills. I am looking forward to sharing what I learned after I broke down my mistakes and set up a daily learning routine.`,
  },
  {
    label: 'Sample: News / Reddit',
    text: `When the storm broke out near the coast, local volunteers carried out rescue operations without waiting for orders. According to officials, the crisis was brought about by heavy rainfall, although the community was well aware of the risks. In the end, their teamwork turned out to be a great example of civic engagement.`,
  },
];

const THEMES = [
  { id: 'emerald', label: 'Emerald', icon: Sun },
  { id: 'sepia', label: 'Paper', icon: ScrollText },
  { id: 'night', label: 'Night', icon: Moon },
];

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('hsc_theme') || 'emerald');
  const [appMode, setAppMode] = useState('hsc'); // 'hsc' | 'class2' | 'paste'
  const [unitId, setUnitId] = useState(UNITS[0].id);
  const [lessonId, setLessonId] = useState(UNITS[0].lessons[0].id);
  const [c2UnitId, setC2UnitId] = useState(CLASS2_UNITS[0].id);
  const [c2LessonId, setC2LessonId] = useState(CLASS2_UNITS[0].lessons[0].id);

  const [customInput, setCustomInput] = useState(
    () => localStorage.getItem('hsc_custom_text') || SAMPLE_POSTS[0].text
  );
  const [customLines, setCustomLines] = useState([]);
  const [analyzingCustom, setAnalyzingCustom] = useState(false);

  const combinedVocab = useMemo(() => buildCombinedVocabMap(), []);

  const [showBangla, setShowBangla] = useState(true);
  const [showNotes, setShowNotes] = useState(true);
  const [speechRate, setSpeechRate] = useState(1.0);

  const [selectedToken, setSelectedToken] = useState(null);
  const [fallbackEntry, setFallbackEntry] = useState(null);
  const [loadingLookup, setLoadingLookup] = useState(false);

  const [speakingLineId, setSpeakingLineId] = useState(null);
  const [recordingLineId, setRecordingLineId] = useState(null);
  const [micResults, setMicResults] = useState({});
  const [micTranscript, setMicTranscript] = useState('');
  const [micError, setMicError] = useState('');
  const [recognitionRef, setRecognitionRef] = useState(null);

  const [showWordbook, setShowWordbook] = useState(false);
  const [wordbook, setWordbook] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hsc_wordbook') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('hsc_theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('hsc_wordbook', JSON.stringify(wordbook));
  }, [wordbook]);

  const activeUnits = appMode === 'class2' ? CLASS2_UNITS : UNITS;
  const activeUnitId = appMode === 'class2' ? c2UnitId : unitId;
  const activeLessonId = appMode === 'class2' ? c2LessonId : lessonId;

  const currentUnit = useMemo(
    () => activeUnits.find((u) => u.id === activeUnitId) || activeUnits[0],
    [activeUnits, activeUnitId]
  );

  const currentLesson = useMemo(
    () => currentUnit.lessons.find((l) => l.id === activeLessonId) || currentUnit.lessons[0],
    [currentUnit, activeLessonId]
  );

  // Stop audio/mic when switching units or lessons
  const resetInteractionState = () => {
    stopSpeaking();
    recognitionRef?.stop();
    setSpeakingLineId(null);
    setRecordingLineId(null);
    setSelectedToken(null);
    setFallbackEntry(null);
    setMicResults({});
    setMicTranscript('');
    setMicError('');
  };

  const handleSelectUnit = (unit) => {
    resetInteractionState();
    if (appMode === 'class2') {
      setC2UnitId(unit.id);
      setC2LessonId(unit.lessons[0].id);
    } else {
      setUnitId(unit.id);
      setLessonId(unit.lessons[0].id);
    }
  };

  const handleSelectLesson = (id) => {
    resetInteractionState();
    if (appMode === 'class2') {
      setC2LessonId(id);
    } else {
      setLessonId(id);
    }
  };

  // Look up token in lesson's context-first vocab (or combined vocab in paste mode), otherwise fallback
  const handleSelectToken = async (tok) => {
    setSelectedToken(tok);
    setFallbackEntry(null);

    const vocabSource = appMode === 'paste' ? combinedVocab : currentLesson.vocab;
    const localEntry =
      vocabSource?.[tok.key] ||
      vocabSource?.[tok.display.toLowerCase()] ||
      combinedVocab?.[tok.key];

    if (localEntry) {
      return;
    }

    setLoadingLookup(true);
    const live = await fetchLiveWordFallback(tok.display);
    setFallbackEntry(live);
    setLoadingLookup(false);
  };

  const activeEntry = useMemo(() => {
    if (!selectedToken) return null;
    const vocabSource = appMode === 'paste' ? combinedVocab : currentLesson.vocab;
    return (
      vocabSource?.[selectedToken.key] ||
      vocabSource?.[selectedToken.display.toLowerCase()] ||
      combinedVocab?.[selectedToken.key] ||
      fallbackEntry
    );
  }, [selectedToken, currentLesson, appMode, combinedVocab, fallbackEntry]);

  const handleAnalyzeCustom = async (textOverride) => {
    const raw = typeof textOverride === 'string' ? textOverride : customInput;
    if (!raw.trim()) return;
    resetInteractionState();
    localStorage.setItem('hsc_custom_text', raw);
    setAnalyzingCustom(true);
    const lines = await analyzeCustomText(raw);
    setCustomLines(lines);
    setAnalyzingCustom(false);
  };

  const handleToggleBookmark = (key, entry) => {
    setWordbook((prev) => {
      const exists = prev.some((item) => item.key === key);
      if (exists) return prev.filter((item) => item.key !== key);
      return [
        {
          key,
          word: entry?.word || selectedToken?.display || key,
          ipa: entry?.ipa || '',
          meaningBn: entry?.contextMeaningBn || 'সংরক্ষিত শব্দ',
        },
        ...prev,
      ];
    });
  };

  const handlePlayLine = (line) => {
    if (speakingLineId === line.id) {
      stopSpeaking();
      setSpeakingLineId(null);
      return;
    }
    speakText(line.en, {
      rate: speechRate,
      onStart: () => setSpeakingLineId(line.id),
      onEnd: () => setSpeakingLineId(null),
    });
  };

  const handleMicLine = (line) => {
    setMicError('');
    if (recordingLineId === line.id) {
      recognitionRef?.stop();
      setRecordingLineId(null);
      return;
    }
    recognitionRef?.stop();
    setRecordingLineId(line.id);
    setMicTranscript('');

    const rec = startMicCheck({
      targetText: line.en,
      onProgress: (map, transcript) => {
        setMicResults((prev) => ({ ...prev, [line.id]: map }));
        setMicTranscript(transcript);
      },
      onFinish: (map, transcript) => {
        setMicResults((prev) => ({ ...prev, [line.id]: map }));
        setMicTranscript(transcript);
        setRecordingLineId(null);
      },
      onError: (msg) => {
        setMicError(msg);
        setRecordingLineId(null);
      },
    });
    setRecognitionRef(rec);
  };

  const isBookmarked = selectedToken
    ? wordbook.some((item) => item.key === selectedToken.key)
    : false;

  return (
    <div>
      {/* Skip link for keyboard accessibility */}
      <a href="#main-reader" className="skip-link">
        Skip to reader
      </a>

      {/* Single-row Sticky Top Header */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <BookOpen size={18} />
            </div>
            <div>
              <div className="brand-title">Easy English</div>
              <div className="brand-sub">
                {appMode === 'class2'
                  ? 'Class 2 · English for Today'
                  : appMode === 'paste'
                    ? 'Paste & Analyze'
                    : 'HSC XI–XII · English For Today'}
              </div>
            </div>
          </div>

          <nav className="segmented" aria-label="Reading mode">
            <button
              type="button"
              className={`seg-btn ${appMode === 'hsc' ? 'active' : ''}`}
              onClick={() => {
                resetInteractionState();
                setAppMode('hsc');
              }}
            >
              <BookOpen size={14} />
              HSC XI–XII
            </button>
            <button
              type="button"
              className={`seg-btn ${appMode === 'class2' ? 'active' : ''}`}
              onClick={() => {
                resetInteractionState();
                setAppMode('class2');
              }}
            >
              <GraduationCap size={14} />
              Class 2
            </button>
            <button
              type="button"
              className={`seg-btn ${appMode === 'paste' ? 'active' : ''}`}
              onClick={() => {
                resetInteractionState();
                setAppMode('paste');
                if (customLines.length === 0 && customInput.trim()) {
                  handleAnalyzeCustom(customInput);
                }
              }}
            >
              <ClipboardPaste size={14} />
              Paste & Analyze
            </button>
          </nav>

          <div className="topbar-right">
            <button
              type="button"
              className="btn-outline"
              onClick={() => setShowWordbook(true)}
            >
              <Bookmark size={14} />
              Wordbook ({wordbook.length})
            </button>

            <div className="segmented" role="group" aria-label="Color theme">
              {THEMES.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`seg-btn ${theme === t.id ? 'active' : ''}`}
                    onClick={() => setTheme(t.id)}
                    aria-label={`${t.label} theme`}
                    title={`${t.label} Theme`}
                  >
                    <Icon size={14} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <main id="main-reader" className="app-shell">
        {/* Unit & Lesson Navigation (in HSC or Class 2 mode) */}
        {appMode !== 'paste' && (
          <section className="curriculum-bar" aria-label="Unit and lesson selector">
            <div className="unit-strip">
              {activeUnits.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className={`unit-pill ${u.id === currentUnit.id ? 'active' : ''}`}
                  onClick={() => handleSelectUnit(u)}
                >
                  Unit {u.number}: {u.title}
                </button>
              ))}
            </div>

            <div className="lesson-strip">
              <div className="unit-caption">{currentUnit.subtitleBn}</div>
              <div className="lesson-tabs">
                {currentUnit.lessons.map((lesson) => (
                  <button
                    key={lesson.id}
                    type="button"
                    className={`lesson-tab ${lesson.id === currentLesson.id ? 'active' : ''}`}
                    onClick={() => handleSelectLesson(lesson.id)}
                  >
                    Lesson {lesson.number}: {lesson.title}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Main 2-Column Reader Layout */}
        <div className="reader-grid">
          {/* Left Column: Passage + Exercises OR Custom Paste Reader */}
          <div>
            {appMode === 'paste' ? (
              <article className="card passage-card">
                <div className="passage-header">
                  <div>
                    <h1 className="passage-title">Paste & Analyze Any English Text</h1>
                    <div className="passage-subtitle">
                      পত্রিকা, Reddit, LinkedIn বা যেকোনো ইংরেজি লেখা পেস্ট করুন—অটোমেটিক Appropriate Preposition, Phrasal Verb, বাংলা অনুবাদ ও শব্দার্থ দেখুন
                    </div>
                  </div>
                </div>

                <div className="reader-controls">
                  <div className="legend-inline">
                    <span>
                      <span className="dot-phrase" />
                      স্বয়ংক্রিয় Appropriate Preposition / Phrasal Verb
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`icon-btn ${speechRate < 1 ? 'active' : ''}`}
                      onClick={() => setSpeechRate((r) => (r === 1.0 ? 0.75 : 1.0))}
                    >
                      <Gauge size={13} />
                      {speechRate === 1.0 ? '1.0x' : '0.75x Slow'}
                    </button>
                    <button
                      type="button"
                      className={`icon-btn ${showBangla ? 'active' : ''}`}
                      onClick={() => setShowBangla((v) => !v)}
                    >
                      <Languages size={13} />
                      বাংলা
                    </button>
                  </div>
                </div>

                <textarea
                  className="paste-textarea"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="এখানে যেকোনো ইংরেজি পোস্ট, নিউজ আর্টিকেল বা অনুচ্ছেদ পেস্ট করুন..."
                />

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginTop: 10,
                    marginBottom: 18,
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {SAMPLE_POSTS.map((sample) => (
                      <button
                        key={sample.label}
                        type="button"
                        className="btn-outline"
                        onClick={() => {
                          setCustomInput(sample.text);
                          handleAnalyzeCustom(sample.text);
                        }}
                      >
                        {sample.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => {
                        setCustomInput('');
                        setCustomLines([]);
                        resetInteractionState();
                      }}
                    >
                      <Trash2 size={14} /> Clear
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleAnalyzeCustom()}
                    disabled={analyzingCustom}
                  >
                    <Sparkles size={15} />
                    {analyzingCustom ? 'Analyzing...' : 'Analyze & Read'}
                  </button>
                </div>

                {customLines.length === 0 ? (
                  <div className="inspector-empty" style={{ padding: '24px 12px' }}>
                    উপরের বক্সে লেখা পেস্ট করে <strong>Analyze & Read</strong> বাটনে ক্লিক করুন।
                  </div>
                ) : (
                  customLines.map((line, index) => {
                    const isSpeaking = speakingLineId === line.id;
                    const isRecording = recordingLineId === line.id;
                    return (
                      <div key={line.id} className={`line-row ${isSpeaking ? 'speaking' : ''}`}>
                        <div className="line-meta">
                          <span className="line-num">Sentence {String(index + 1).padStart(2, '0')}</span>
                          <div className="line-controls">
                            <button
                              type="button"
                              className={`icon-btn ${isSpeaking ? 'active' : ''}`}
                              onClick={() => handlePlayLine(line)}
                            >
                              {isSpeaking ? <Square size={12} /> : <Volume2 size={13} />}
                              {isSpeaking ? 'Stop' : 'Listen'}
                            </button>
                            {isMicSupported() && (
                              <button
                                type="button"
                                className={`icon-btn ${isRecording ? 'recording' : ''}`}
                                onClick={() => handleMicLine(line)}
                              >
                                {isRecording ? <MicOff size={13} /> : <Mic size={13} />}
                                {isRecording ? 'Listening...' : 'Read Aloud'}
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="line-en">
                          <TokenizedText
                            text={line.en}
                            phrases={line.phrases || []}
                            selectedKey={selectedToken?.key}
                            onSelectToken={handleSelectToken}
                            micFeedback={micResults[line.id]}
                          />
                        </div>

                        {showBangla && line.bn && <div className="line-bn">{line.bn}</div>}

                        {showNotes && line.note && (
                          <div className="line-note-box">
                            <strong>গ্রামার নোট:</strong> {line.note}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </article>
            ) : (
              <>
                <article className="card passage-card">
                  <div className="passage-header">
                    <div>
                      <h1 className="passage-title">
                        Lesson {currentLesson.number}: {currentLesson.title}
                      </h1>
                      <div className="passage-subtitle">{currentLesson.subtitleBn}</div>
                    </div>
                  </div>

                  <div className="reader-controls">
                    <div className="legend-inline">
                      <span>
                        <span className="dot-phrase" />
                        Appropriate Preposition / Phrasal Verb
                      </span>
                      <span>শব্দে ক্লিক = অর্থ ও উচ্চারণ</span>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`icon-btn ${speechRate < 1 ? 'active' : ''}`}
                        onClick={() => setSpeechRate((r) => (r === 1.0 ? 0.75 : 1.0))}
                      >
                        <Gauge size={13} />
                        {speechRate === 1.0 ? '1.0x' : '0.75x Slow'}
                      </button>
                      <button
                        type="button"
                        className={`icon-btn ${showBangla ? 'active' : ''}`}
                        onClick={() => setShowBangla((v) => !v)}
                      >
                        <Languages size={13} />
                        বাংলা
                      </button>
                      <button
                        type="button"
                        className={`icon-btn ${showNotes ? 'active' : ''}`}
                        onClick={() => setShowNotes((v) => !v)}
                      >
                        <Lightbulb size={13} />
                        টিপস
                      </button>
                    </div>
                  </div>

                  {micError && (
                    <div className="teacher-tip" style={{ marginBottom: 14 }}>
                      {micError}
                    </div>
                  )}
                  {micTranscript && (
                    <div className="line-note-box" style={{ marginBottom: 14 }}>
                      <strong>আপনার উচ্চারণ শোনা গেছে:</strong> “{micTranscript}”
                    </div>
                  )}

                  {/* Sections & Bilingual Lines */}
                  {currentLesson.sections.map((sec) => (
                    <div key={sec.id}>
                      <div className="section-heading">
                        <h2>{sec.title}</h2>
                        {sec.subtitleBn && <p>{sec.subtitleBn}</p>}
                      </div>

                      {sec.lines.map((line, index) => {
                        const isSpeaking = speakingLineId === line.id;
                        const isRecording = recordingLineId === line.id;
                        return (
                          <div
                            key={line.id}
                            className={`line-row ${isSpeaking ? 'speaking' : ''}`}
                          >
                            <div className="line-meta">
                              <span className="line-num">Line {String(index + 1).padStart(2, '0')}</span>
                              <div className="line-controls">
                                <button
                                  type="button"
                                  className={`icon-btn ${isSpeaking ? 'active' : ''}`}
                                  onClick={() => handlePlayLine(line)}
                                  title="লাইনটি শুনুন"
                                >
                                  {isSpeaking ? <Square size={12} /> : <Volume2 size={13} />}
                                  {isSpeaking ? 'Stop' : 'Listen'}
                                </button>

                                {isMicSupported() && (
                                  <button
                                    type="button"
                                    className={`icon-btn ${isRecording ? 'recording' : ''}`}
                                    onClick={() => handleMicLine(line)}
                                    title="মাইক্রোফোনে পড়ে যাচাই করুন"
                                  >
                                    {isRecording ? <MicOff size={13} /> : <Mic size={13} />}
                                    {isRecording ? 'Listening...' : 'Read Aloud'}
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="line-en">
                              <TokenizedText
                                text={line.en}
                                phrases={line.phrases || []}
                                selectedKey={selectedToken?.key}
                                onSelectToken={handleSelectToken}
                                micFeedback={micResults[line.id]}
                              />
                            </div>

                            {showBangla && line.bn && <div className="line-bn">{line.bn}</div>}

                            {showNotes && line.note && (
                              <div className="line-note-box">
                                <strong>টিচারের ব্যাখ্যা:</strong> {line.note}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {sec.banglaOriginal && (
                        <div style={{ marginTop: 14 }}>
                          <div className="detail-label">মূল বাংলা কবিতা (তুলনার জন্য):</div>
                          <div className="bn-poem-box">{sec.banglaOriginal}</div>
                        </div>
                      )}
                    </div>
                  ))}
                </article>

                {/* End-of-Lesson Questions & Model Answers */}
                <section className="card qa-section">
                  <div className="passage-header" style={{ marginBottom: 8 }}>
                    <div>
                      <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
                        Lesson Questions & Model Answers
                      </h2>
                      <div className="passage-subtitle">
                        বইয়ের শেষের প্রশ্ন ও স্ট্যান্ডার্ড উত্তর (উত্তরের যেকোনো ইংরেজি শব্দে ক্লিক করেও অর্থ দেখতে পারবেন)
                      </div>
                    </div>
                  </div>

                  {currentLesson.exercises.map((ex, i) => (
                    <div key={i} className="qa-item">
                      <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--primary)', marginBottom: 4 }}>
                        {ex.activity}
                      </div>
                      <div className="qa-question">{ex.question}</div>
                      <div className="qa-answer">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--ok)', fontWeight: 700, marginBottom: 4 }}>
                          <CheckCircle2 size={14} /> Model Answer
                        </div>
                        <TokenizedText
                          text={ex.answerEn}
                          phrases={ex.phrases || []}
                          selectedKey={selectedToken?.key}
                          onSelectToken={handleSelectToken}
                        />
                        {showBangla && ex.answerBn && (
                          <div className="qa-answer-bn">
                            <strong>বাংলায়:</strong> {ex.answerBn}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </section>
              </>
            )}
          </div>

          {/* Right Column: Sticky Word & Phrase Inspector (Slide-up sheet on mobile) */}
          <aside className={`inspector-sticky ${selectedToken ? 'has-selection' : ''}`}>
            <WordInspector
              selectedToken={selectedToken}
              entry={activeEntry}
              loading={loadingLookup}
              isBookmarked={isBookmarked}
              onToggleBookmark={handleToggleBookmark}
              onClose={() => setSelectedToken(null)}
            />
          </aside>
        </div>
      </main>

      {showWordbook && (
        <WordbookModal
          items={wordbook}
          onClose={() => setShowWordbook(false)}
          onRemove={(key) => setWordbook((prev) => prev.filter((i) => i.key !== key))}
        />
      )}
    </div>
  );
}
