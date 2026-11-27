// Web Speech API interface definitions
import type { SupportedLanguage } from '../types';

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface ISpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: ISpeechRecognition, ev: Event) => void) | null;
  onresult: ((this: ISpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((this: ISpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
  onend: ((this: ISpeechRecognition, ev: Event) => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: { new(): ISpeechRecognition };
    webkitSpeechRecognition?: { new(): ISpeechRecognition };
  }
}

export const isSpeechRecognitionSupported = (): boolean => {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
};

export const isSpeechSynthesisSupported = (): boolean => {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
};

export class SpeechManager {
  private recognition: ISpeechRecognition | null = null;
  private isListening = false;
  private currentLanguage: SupportedLanguage = 'en-IN';
  private onInterimText: (text: string) => void;
  private onFinalText: (text: string) => void;
  private onError: (error: string) => void;
  private onStateChange: (listening: boolean) => void;

  constructor(
    onInterimText: (text: string) => void,
    onFinalText: (text: string) => void,
    onError: (error: string) => void,
    onStateChange: (listening: boolean) => void,
    initialLanguage: SupportedLanguage = 'en-IN'
  ) {
    this.onInterimText = onInterimText;
    this.onFinalText = onFinalText;
    this.onError = onError;
    this.onStateChange = onStateChange;
    this.currentLanguage = initialLanguage;

    this.initRecognition();
  }

  private initRecognition() {
    if (isSpeechRecognitionSupported()) {
      const SpeechRecognitionConstructor = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognitionConstructor) {
        this.recognition = new SpeechRecognitionConstructor();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = this.currentLanguage;

        this.recognition.onstart = () => {
          this.isListening = true;
          this.onStateChange(true);
        };

        this.recognition.onresult = (event: SpeechRecognitionEvent) => {
          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcript + ' ';
            } else {
              interimTranscript += transcript;
            }
          }

          if (interimTranscript) {
            this.onInterimText(interimTranscript);
          }
          if (finalTranscript) {
            this.onFinalText(finalTranscript.trim());
          }
        };

        this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          this.isListening = false;
          this.onStateChange(false);

          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            this.onError('Microphone permission was denied. Please allow microphone access in your browser settings.');
          } else if (event.error === 'no-speech') {
            this.onError('No speech detected. Please try speaking closer to the microphone.');
          } else if (event.error === 'audio-capture') {
            this.onError('No microphone hardware detected on this device.');
          } else if (event.error !== 'aborted') {
            this.onError(`Speech recognition error: ${event.error}`);
          }
        };

        this.recognition.onend = () => {
          this.isListening = false;
          this.onStateChange(false);
        };
      }
    }
  }

  public setLanguage(lang: SupportedLanguage) {
    this.currentLanguage = lang;
    if (this.recognition) {
      this.recognition.lang = lang;
    }
  }

  public start(): boolean {
    if (!this.recognition) {
      this.onError('Web Speech API is not supported in this browser. Please use the text input below.');
      return false;
    }
    try {
      this.recognition.lang = this.currentLanguage;
      this.recognition.start();
      return true;
    } catch (e) {
      console.error('Speech recognition start failed:', e);
      return false;
    }
  }

  public stop(): void {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.error('Speech recognition stop failed:', e);
      }
    }
    this.isListening = false;
    this.onStateChange(false);
  }

  public static speak(text: string, lang: string = 'en-IN'): void {
    if (!isSpeechSynthesisSupported()) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.lang = lang;
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis playback error:', err);
    }
  }

  public static stopSpeaking(): void {
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
  }
}
