export type SpeechLang = 'en-IN' | 'hi-IN' | 'te-IN';

export function isSpeechRecognitionSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)
  );
}

export function startVoiceInput(
  lang: SpeechLang,
  onResult: (transcript: string) => void,
  onError: (msg: string) => void
): () => void {
  const Win = window as unknown as {
    SpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      start: () => void;
      stop: () => void;
    };
    webkitSpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      start: () => void;
      stop: () => void;
    };
  };

  const Rec = Win.SpeechRecognition ?? Win.webkitSpeechRecognition;
  if (!Rec) {
    onError('Voice input is not supported in this browser. Please type instead.');
    return () => {};
  }

  const recognition = new Rec();
  recognition.lang = lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (e) => {
    const text = e.results?.[0]?.[0]?.transcript ?? '';
    if (text) onResult(text);
  };
  recognition.onerror = () => {
    onError('Could not capture voice audio. Check microphone permissions or type instead.');
  };
  recognition.start();
  return () => {
    try {
      recognition.stop();
    } catch {
      // ignore
    }
  };
}

export function speakText(text: string, lang: SpeechLang): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  window.speechSynthesis.speak(utter);
  return true;
}
