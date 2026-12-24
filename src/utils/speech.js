export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking() {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(text, { rate = 1.0, onStart, onEnd } = {}) {
  if (!isSpeechSupported() || !text) return;
  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = rate;

  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => v.lang.startsWith('en-GB') && v.name.includes('Natural')) ||
    voices.find((v) => v.lang.startsWith('en-US') && v.name.includes('Natural')) ||
    voices.find((v) => v.lang.startsWith('en'));
  if (preferred) utter.voice = preferred;

  utter.onstart = () => onStart?.();
  utter.onend = () => onEnd?.();
  utter.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utter);
}

export function isMicSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/**
 * Compares spoken transcript against target English line words.
 * Returns a map of lowercase cleanWord -> 'ok' | 'near' | 'miss'
 */
export function evaluateSpokenLine(targetText, spokenTranscript) {
  const clean = (s) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s-]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

  const targetWords = clean(targetText);
  const spokenSet = new Set(clean(spokenTranscript));

  const result = {};
  for (const w of targetWords) {
    if (spokenSet.has(w)) {
      result[w] = 'ok';
    } else {
      const near = [...spokenSet].some(
        (sw) => sw.length > 3 && (sw.startsWith(w.slice(0, 3)) || w.startsWith(sw.slice(0, 3)))
      );
      result[w] = near ? 'near' : 'miss';
    }
  }
  return result;
}

export function startMicCheck({ targetText, onProgress, onFinish, onError }) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    onError?.('আপনার ব্রাউজার মাইক্রোফোন স্পিচ রিকগনিশন সাপোর্ট করে না (Google Chrome ব্যবহার করুন)।');
    return null;
  }

  const recognition = new SpeechRec();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = false;

  let latestTranscript = '';

  recognition.onresult = (event) => {
    let text = '';
    for (let i = 0; i < event.results.length; i++) {
      text += ' ' + event.results[i][0].transcript;
    }
    latestTranscript = text.trim();
    onProgress?.(evaluateSpokenLine(targetText, latestTranscript), latestTranscript);
  };

  recognition.onerror = (e) => {
    onError?.(e.error === 'not-allowed' ? 'মাইক্রোফোন পারমিশন দেওয়া হয়নি।' : `Speech error: ${e.error}`);
  };

  recognition.onend = () => {
    onFinish?.(evaluateSpokenLine(targetText, latestTranscript), latestTranscript);
  };

  recognition.start();
  return recognition;
}
