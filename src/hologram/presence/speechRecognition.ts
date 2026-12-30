/**
 * Browser Web Speech API wrapper. Owner-approved for speech recognition.
 * Actual words come from this pipeline, not from lip reading.
 */

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export interface SpeechRecognitionResultEventLike {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0?: { transcript?: string } }>;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | undefined {
  if (typeof window === 'undefined') return undefined;
  const speechWindow = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}

export class DaisySpeechRecognizer {
  private recognition: SpeechRecognitionLike | null = null;
  private transcript = '';
  private readonly Recognition: SpeechRecognitionConstructor | undefined;

  constructor(Recognition: SpeechRecognitionConstructor | undefined = getSpeechRecognitionConstructor()) {
    this.Recognition = Recognition;
  }

  public get supported(): boolean {
    return Boolean(this.Recognition);
  }

  public start(onFinal?: (text: string) => void): boolean {
    if (!this.Recognition) return false;
    this.stop();
    this.transcript = '';
    try {
      const recognition = new this.Recognition();
      recognition.lang = 'en-US';
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const piece = result?.[0]?.transcript?.trim();
          if (result?.isFinal && piece) {
            this.transcript = [this.transcript, piece].filter(Boolean).join(' ');
          }
        }
      };
      recognition.onerror = () => {
        this.recognition = null;
      };
      recognition.onend = () => {
        const text = this.transcript.trim();
        this.recognition = null;
        if (text) onFinal?.(text);
      };
      this.recognition = recognition;
      recognition.start();
      return true;
    } catch {
      this.recognition = null;
      return false;
    }
  }

  public stop(): string {
    const recognition = this.recognition;
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        try {
          recognition.abort();
        } catch {
          // ignore
        }
      }
    }
    this.recognition = null;
    return this.transcript.trim();
  }

  public abort(): void {
    try {
      this.recognition?.abort();
    } catch {
      // ignore
    }
    this.recognition = null;
    this.transcript = '';
  }
}
