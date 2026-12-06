/**
 * Browser Web Speech API helpers (zero cost, works natively on mobile & desktop Chrome/Safari).
 */

export function isSpeechRecognitionSupported() {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function startVoiceRecognition({ locale = 'en-IN', onTranscript, onError, onEnd }) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    onError?.('Speech recognition is not supported in this browser.');
    return () => {};
  }

  const recognition = new SpeechRecognition();
  recognition.lang = locale;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let stopped = false;

  recognition.onresult = (event) => {
    let text = '';
    for (let i = 0; i < event.results.length; i += 1) {
      text += event.results[i][0].transcript;
    }
    onTranscript?.(text.trim(), event.results[event.results.length - 1]?.isFinal);
  };

  recognition.onerror = (event) => {
    if (!stopped) {
      onError?.(event.error === 'not-allowed' ? 'Microphone permission denied.' : `Mic error: ${event.error}`);
    }
  };

  recognition.onend = () => {
    if (!stopped) onEnd?.();
  };

  try {
    recognition.start();
  } catch (err) {
    onError?.(err?.message || 'Unable to start microphone.');
  }

  return () => {
    stopped = true;
    try {
      recognition.stop();
    } catch {
      // Ignore already stopped recognition
    }
  };
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(text, locale = 'en-IN', { onStart, onEnd, onError } = {}) {
  if (!isSpeechSynthesisSupported() || !text) {
    onError?.('Text-to-speech unavailable.');
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.rate = 0.95; // Slightly slower for clarity

  const voices = window.speechSynthesis.getVoices();
  const exactVoice =
    voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(locale.split('-')[0].toLowerCase()));
  if (exactVoice) utterance.voice = exactVoice;

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utterance);
}
