/**
 * Starts speech recognition once per listening turn and stops it on endpoint.
 * Restarting recognition every animation frame clears the transcript and drops speech.
 */

import type { DaisySpeechRecognizer } from './speechRecognition';

export class DaisyListenCapture {
  private active = false;
  private readonly recognizer: DaisySpeechRecognizer;

  constructor(recognizer: DaisySpeechRecognizer) {
    this.recognizer = recognizer;
  }

  public get listening(): boolean {
    return this.active;
  }

  public sync(shouldListen: boolean, onFinal: (text: string) => void): void {
    if (shouldListen) {
      if (this.active) return;
      this.active = this.recognizer.start((text) => {
        this.active = false;
        onFinal(text);
      });
      return;
    }
    this.finish(onFinal);
  }

  public finish(onFinal?: (text: string) => void): string {
    if (!this.active && !this.recognizer.isActive) {
      return '';
    }
    this.active = false;
    // stop() delivers the transcript once through the start() callback.
    void onFinal;
    return this.recognizer.stop();
  }

  public abort(): void {
    this.active = false;
    this.recognizer.abort();
  }
}
