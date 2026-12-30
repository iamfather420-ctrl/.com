/**
 * SIMULATED vision, tracking, and speech-intent tests. Not real-camera checks.
 */
import assert from 'node:assert/strict';
import { FaceDetectorVisionProvider } from '../faceDetectorVisionProvider';
import { HeuristicVisionProvider } from '../heuristicVisionProvider';
import { SimulatedVisionProvider, simulatedFace } from '../simulatedVisionProvider';
import { estimatePartner } from '../personTracker';
import { fuseSpeechIntent, attentionDetected } from '../speechIntentFusion';
import { hologramTargetFromPresence, smoothToward } from '../hologramBehavior';
import type { RgbaFrame, VadFrameResult } from '../types';

function blankFrame(timestampMs: number, paint?: (data: Uint8ClampedArray, w: number, h: number) => void): RgbaFrame {
  const width = 80;
  const height = 60;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 12;
    data[i + 1] = 16;
    data[i + 2] = 22;
    data[i + 3] = 255;
  }
  paint?.(data, width, height);
  return { width, height, data, timestampMs };
}

function speakingVad(): VadFrameResult {
  return {
    timestampMs: 0,
    rms: 0.12,
    zeroCrossingRate: 0.08,
    spectralCentroidHz: 400,
    spectralFlatness: 0.2,
    speechBandRatio: 0.7,
    speaking: true,
    onset: true,
    endpoint: false,
    thinkPause: false,
    coughLike: false,
    noiseLike: false,
    playbackGated: false,
    bargeIn: false,
    event: 'onset',
    confidence: 0.8,
  };
}

async function runTests() {
  const detector = {
    detect: async () => [
      { boundingBox: { x: 20, y: 10, width: 24, height: 32 } },
    ],
  };
  const faceProvider = new FaceDetectorVisionProvider(detector);
  await faceProvider.start();
  const faceResult = await faceProvider.processFrame(blankFrame(0));
  assert.equal(faceResult.gazeSupported, false);
  assert.equal(faceResult.mouthSupported, false);
  assert.equal(faceResult.faces[0]?.gazeTowardDaisy.status, 'unsupported');
  assert.equal(faceResult.faces[0]?.mouthMoving.status, 'unsupported');
  assert.equal(faceResult.faces[0]?.gazeTowardDaisy.value, null);
  faceProvider.stop();

  const heuristic = new HeuristicVisionProvider();
  await heuristic.start();
  const skinFrame = blankFrame(0, (data, w) => {
    for (let y = 12; y < 40; y += 1) {
      for (let x = 24; x < 52; x += 1) {
        const p = (y * w + x) * 4;
        data[p] = 196;
        data[p + 1] = 142;
        data[p + 2] = 110;
      }
    }
  });
  const heuristicResult = heuristic.processFrame(skinFrame);
  assert.equal(heuristicResult.confidenceClass, 'heuristic-low-confidence');
  assert.match(heuristicResult.providerLabel, /Low-confidence/i);
  assert.equal(heuristicResult.faces[0]?.mouthMoving.status ?? 'unsupported', 'unsupported');
  heuristic.stop();

  const simulated = new SimulatedVisionProvider();
  await simulated.start();
  simulated.setScript([
    { timestampMs: 0, faces: [] },
    { timestampMs: 100, faces: [simulatedFace({ trackId: 'track-1', x: 0.4, approaching: true })] },
    {
      timestampMs: 200,
      faces: [
        simulatedFace({ trackId: 'track-1', x: 0.38 }),
        simulatedFace({ trackId: 'track-2', x: 0.7 }),
      ],
    },
  ]);
  const entered = simulated.processFrame(blankFrame(100));
  assert.equal(entered.faces.length, 1);
  assert.equal(entered.confidenceClass, 'simulated');
  const multi = simulated.processFrame(blankFrame(200));
  assert.equal(multi.faces.length, 2);

  const looking = attentionDetected({
    ...entered,
    faces: [simulatedFace({ trackId: 'track-1', x: 0.39, headYaw: 0.05 })],
  });
  assert.equal(looking.looking, true);

  const lookOnly = fuseSpeechIntent({
    vision: {
      ...entered,
      faces: [simulatedFace({ trackId: 'track-1', x: 0.39, headYaw: 0.02 })],
    },
    vad: null,
    autoConversation: true,
    alreadyConversing: false,
    previousPartnerId: null,
    pushToTalk: false,
  });
  assert.equal(lookOnly.detected, false);
  assert.equal(lookOnly.lookingAlone, true);

  const intent = fuseSpeechIntent({
    vision: {
      ...entered,
      faces: [simulatedFace({ trackId: 'track-1', x: 0.39, headYaw: 0.02 })],
    },
    vad: speakingVad(),
    autoConversation: true,
    alreadyConversing: false,
    previousPartnerId: null,
    pushToTalk: false,
  });
  assert.equal(intent.detected, true);
  assert.equal(intent.mouthUnsupported, true);

  const ambiguous = estimatePartner({
    faces: [
      simulatedFace({ trackId: 'track-1', x: 0.3, headYaw: 0.0 }),
      simulatedFace({ trackId: 'track-2', x: 0.32, headYaw: 0.01 }),
    ],
    previousPartnerId: null,
    vadSpeaking: true,
  });
  assert.equal(ambiguous.ambiguous, true);

  const pose = hologramTargetFromPresence({
    state: 'ATTENTION_DETECTED',
    partner: simulatedFace({ trackId: 'track-1', x: 0.2 }),
    daisyScreenX: 0.8,
  });
  assert.ok(pose.lookX < 0);
  const smoothed = smoothToward(0, pose.lookX, 0.016, 0.28);
  assert.ok(Math.abs(smoothed) < Math.abs(pose.lookX), 'orientation must ease rather than snap');

  const thinking = hologramTargetFromPresence({
    state: 'PROCESSING',
    partner: simulatedFace({ trackId: 'track-1', x: 0.4 }),
    daisyScreenX: 0.8,
  });
  assert.equal(thinking.thinking, true);
  assert.equal(thinking.speaking, false);

  console.log('ALL SIMULATED DAISY VISION AND SPEECH-INTENT TESTS PASSED');
}

runTests().catch((error) => {
  console.error('TEST FAILURE:', error);
  process.exit(1);
});
