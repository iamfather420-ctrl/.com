/**
 * SIMULATED listen-capture tests. Mock speech recognition only. Not a real-microphone check.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DaisyListenCapture } from '../listenCapture';
import {
  DaisySpeechRecognizer,
  type SpeechRecognitionLike,
  type SpeechRecognitionResultEventLike,
} from '../speechRecognition';

class FakeRecognition implements SpeechRecognitionLike {
  public static instances: FakeRecognition[] = [];
  public lang = '';
  public continuous = false;
  public interimResults = false;
  public maxAlternatives = 1;
  public onresult: ((event: SpeechRecognitionResultEventLike) => void) | null = null;
  public onerror: ((event?: { error?: string }) => void) | null = null;
  public onend: (() => void) | null = null;
  public startCount = 0;
  public stopCount = 0;

  constructor() {
    FakeRecognition.instances.push(this);
  }

  public start(): void {
    this.startCount += 1;
  }

  public stop(): void {
    this.stopCount += 1;
    this.onend?.();
  }

  public abort(): void {
    this.onend = null;
  }

  public emitFinal(transcript: string): void {
    this.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript } }],
    });
  }
}

async function runTests() {
  FakeRecognition.instances = [];
  const recognizer = new DaisySpeechRecognizer(
    FakeRecognition as unknown as new () => SpeechRecognitionLike
  );
  const capture = new DaisyListenCapture(recognizer);
  const heard: string[] = [];

  capture.sync(true, (text) => heard.push(text));
  capture.sync(true, (text) => heard.push(text));
  capture.sync(true, (text) => heard.push(text));
  assert.equal(FakeRecognition.instances.length, 1, 'listening must start recognition once per turn');
  assert.equal(FakeRecognition.instances[0]?.startCount, 1);
  assert.equal(capture.listening, true);

  FakeRecognition.instances[0]?.emitFinal('What is SOLVEX?');
  const submitted = capture.finish();
  assert.equal(submitted, 'What is SOLVEX?');
  assert.deepEqual(heard, ['What is SOLVEX?']);
  assert.equal(capture.listening, false);

  capture.sync(true, (text) => heard.push(text));
  assert.equal(
    FakeRecognition.instances.length,
    2,
    'a later turn may start a new recognition session'
  );
  capture.sync(false, (text) => heard.push(text));
  assert.equal(capture.listening, false);

  const hook = readFileSync(path.resolve('src/hologram/presence/useDaisyPresence.ts'), 'utf8');
  assert.equal(
    hook.includes('recognizer.start((text) => optionsRef.current.onTranscript(text))'),
    false,
    'the presence loop must not restart recognition on every tick'
  );
  assert.match(hook, /listenCapture\.sync/);
  assert.match(hook, /result\.endpoint/);

  const controls = readFileSync(path.resolve('src/components/DaisyPresenceControls.tsx'), 'utf8');
  const collapsedIndicators = controls.split('{open ?')[0] ?? '';
  assert.match(collapsedIndicators, /Camera \{cameraActive \? 'active'/);
  assert.match(collapsedIndicators, /Mic \{micActive \? 'active'/);
  assert.match(controls, /items-end gap-2/);
  assert.match(controls, /left-\[min\(46rem,calc\(100vw-21\.5rem\)\)\]/);
  assert.match(controls, /max-h-\[min\(16rem,calc\(100vh-12rem\)\)\]/);
  assert.match(controls, /overflow-y-auto/);

  const guide = readFileSync(path.resolve('src/components/SolvexHolographicGuide.tsx'), 'utf8');
  assert.match(guide, /daisyPlaybackEnergy: \(\) => daisyPlaybackEnergyRef\.current/);
  assert.equal(guide.includes('daisyPlaybackEnergy: isSpeaking ? 0.18 : 0'), false);

  console.log('ALL SIMULATED DAISY LISTEN CAPTURE TESTS PASSED');
}

runTests().catch((error) => {
  console.error('TEST FAILURE:', error);
  process.exit(1);
});
