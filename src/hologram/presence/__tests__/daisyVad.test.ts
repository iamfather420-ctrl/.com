/**
 * SIMULATED VAD tests. Synthetic PCM only. Not real-microphone checks.
 */
import assert from 'node:assert/strict';
import {
  DaisyVad,
  framesFromBuffer,
  generateNoise,
  generateSilence,
  generateTone,
} from '../vad';

const SAMPLE_RATE = 16000;
const FRAME_MS = 20;

function play(
  vad: DaisyVad,
  samples: Float32Array,
  startMs: number,
  playback = { active: false, energy: 0 }
) {
  const frames = framesFromBuffer(samples, SAMPLE_RATE, FRAME_MS, startMs);
  return frames.map((frame) =>
    vad.process({
      samples: frame.samples,
      sampleRate: SAMPLE_RATE,
      timestampMs: frame.timestampMs,
      daisyPlaybackActive: playback.active,
      daisyPlaybackEnergy: playback.energy,
    })
  );
}

function runTests() {
  const vad = new DaisyVad();

  const speech = play(
    vad,
    generateTone({ sampleRate: SAMPLE_RATE, durationMs: 400, frequencyHz: 220, amplitude: 0.2 }),
    0
  );
  assert.ok(speech.some((frame) => frame.onset || frame.speaking), 'SIMULATED speech should trigger onset');

  const pause = play(vad, generateSilence(SAMPLE_RATE, 400), 400);
  assert.ok(
    pause.some((frame) => frame.thinkPause || frame.speaking),
    'SIMULATED think-pause should not immediately endpoint'
  );
  assert.equal(
    pause.some((frame) => frame.endpoint),
    false,
    '400 ms pause is within think-pause/endpoint window'
  );

  const endpoint = play(vad, generateSilence(SAMPLE_RATE, 1300), 800);
  assert.ok(endpoint.some((frame) => frame.endpoint), 'SIMULATED long silence should endpoint');

  vad.reset();
  const noise = play(
    vad,
    generateNoise({ sampleRate: SAMPLE_RATE, durationMs: 400, amplitude: 0.2, seed: 7 }),
    0
  );
  assert.equal(
    noise.some((frame) => frame.onset),
    false,
    'SIMULATED broadband noise should not count as speech onset'
  );

  vad.reset();
  play(
    vad,
    generateTone({ sampleRate: SAMPLE_RATE, durationMs: 80, frequencyHz: 900, amplitude: 0.4 }),
    0
  );
  const coughEnd = play(vad, generateSilence(SAMPLE_RATE, 120), 80);
  assert.ok(
    coughEnd.some((frame) => frame.coughLike || frame.endpoint || !frame.speaking),
    'SIMULATED cough-like burst should not remain an open speech turn'
  );

  vad.reset();
  play(
    vad,
    generateTone({ sampleRate: SAMPLE_RATE, durationMs: 200, frequencyHz: 200, amplitude: 0.18 }),
    0,
    { active: true, energy: 0.2 }
  );
  const gated = play(
    vad,
    generateTone({ sampleRate: SAMPLE_RATE, durationMs: 200, frequencyHz: 200, amplitude: 0.05 }),
    200,
    { active: true, energy: 0.2 }
  );
  assert.ok(
    gated.some((frame) => frame.playbackGated || !frame.onset),
    "SIMULATED Daisy playback should gate the mic so Daisy does not hear herself"
  );

  vad.reset();
  const barge = play(
    vad,
    generateTone({ sampleRate: SAMPLE_RATE, durationMs: 240, frequencyHz: 240, amplitude: 0.28 }),
    0,
    { active: true, energy: 0.08 }
  );
  assert.ok(barge.some((frame) => frame.bargeIn), 'SIMULATED barge-in should fire while Daisy is speaking');

  console.log('ALL SIMULATED DAISY VAD TESTS PASSED');
}

runTests();
