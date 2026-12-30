/**
 * SIMULATED privacy and backend-unavailable tests. Not real-device checks.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DaisyPrivacyController, micConstraintsForTests } from '../privacyController';
import { DaisySessionAdapter } from '../daisySessionAdapter';
import { DAISY_UNAVAILABLE_MESSAGE } from '../types';
import { DaisyPresenceRuntime } from '../presenceRuntime';
import { SimulatedVisionProvider, simulatedFace } from '../simulatedVisionProvider';
import { generateTone } from '../vad';

function fakeTrack(kind: 'video' | 'audio') {
  return {
    kind,
    readyState: 'live' as MediaStreamTrackState,
    stop() {
      this.readyState = 'ended';
    },
  };
}

function fakeStream(video: boolean, audio: boolean): MediaStream {
  const tracks = [
    ...(video ? [fakeTrack('video')] : []),
    ...(audio ? [fakeTrack('audio')] : []),
  ];
  return {
    getTracks: () => tracks as unknown as MediaStreamTrack[],
    getVideoTracks: () => tracks.filter((t) => t.kind === 'video') as unknown as MediaStreamTrack[],
    getAudioTracks: () => tracks.filter((t) => t.kind === 'audio') as unknown as MediaStreamTrack[],
  } as unknown as MediaStream;
}

async function runTests() {
  const constraints = micConstraintsForTests();
  assert.equal(constraints.echoCancellation, true);
  assert.equal(constraints.noiseSuppression, true);

  let lastConstraints: MediaStreamConstraints | undefined;
  const privacy = new DaisyPrivacyController({
    getUserMedia: async (constraints) => {
      lastConstraints = constraints;
      return fakeStream(Boolean(constraints.video), Boolean(constraints.audio));
    },
  });

  await privacy.setCameraEnabled(true);
  assert.equal(privacy.snapshot().cameraEnabled, true);
  assert.equal(privacy.snapshot().cameraActive, true);
  assert.equal(privacy.snapshot().micActive, false);

  await privacy.setMicEnabled(true);
  assert.equal(privacy.snapshot().micEnabled, true);
  assert.ok(lastConstraints?.audio);

  privacy.assertNoFrameTransmission();
  await privacy.setPageHidden(true);
  assert.equal(privacy.snapshot().cameraActive, false);
  assert.equal(privacy.snapshot().micActive, false);

  await privacy.setPageHidden(false);
  privacy.revoke();
  assert.equal(privacy.snapshot().cameraActive, false);
  assert.equal(privacy.getStream(), null);

  const adapter = new DaisySessionAdapter({
    backendOrigin: 'https://daisy.invalid.test',
    fetchImpl: (async () => {
      throw new Error('offline');
    }) as typeof fetch,
    connectTimeoutMs: 20,
    turnTimeoutMs: 40,
  });
  const unavailable = await adapter.sendTurn('What is SOLVEX?');
  assert.equal(unavailable.ok, false);
  if (!unavailable.ok) {
    assert.equal(unavailable.text, DAISY_UNAVAILABLE_MESSAGE);
    assert.match(unavailable.text, /Daisy is unavailable/);
    assert.match(unavailable.text, /No simulated answer/);
  }

  const httpAdapter = new DaisySessionAdapter({
    backendOrigin: 'https://daisy.example.test',
    fetchImpl: (async (input) => {
      const url = String(input);
      if (url.endsWith('/api/daisy/chat')) {
        return new Response(JSON.stringify({ success: true, text: 'SOLVEX starts with the problem.', scope: 'PUBLIC_GUIDE' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response('no', { status: 404 });
    }) as typeof fetch,
    webSocketImpl: class {
      readyState = 3;
      addEventListener() {}
      removeEventListener() {}
      send() {}
      close() {}
    } as unknown as typeof WebSocket,
    connectTimeoutMs: 20,
  });
  const httpTurn = await httpAdapter.sendTurn('What is SOLVEX?');
  assert.equal(httpTurn.ok, true);
  if (httpTurn.ok) {
    assert.equal(httpTurn.transport, 'http-chat');
    assert.match(httpTurn.text, /SOLVEX/);
  }

  const vision = new SimulatedVisionProvider();
  const runtime = new DaisyPresenceRuntime({ vision, daisyScreenX: 0.8 });
  await runtime.start();
  const speech = generateTone({
    sampleRate: 16000,
    durationMs: 20,
    frequencyHz: 220,
    amplitude: 0.2,
  });
  let lastState = runtime.machine.snapshot().state;
  for (let t = 0; t <= 400; t += 20) {
    const result = await runtime.tick({
      nowMs: t,
      frame: {
        width: 8,
        height: 8,
        data: new Uint8ClampedArray(8 * 8 * 4),
        timestampMs: t,
      },
      audio: {
        samples: speech,
        sampleRate: 16000,
        daisyPlaybackActive: false,
        daisyPlaybackEnergy: 0,
      },
      autoConversation: true,
      pushToTalk: false,
      cameraEnabled: true,
      micEnabled: true,
    });
    lastState = result.state;
    vision.setScript([
      {
        timestampMs: t,
        faces: [simulatedFace({ trackId: 'track-1', x: 0.4, headYaw: 0.04 })],
      },
    ]);
  }
  assert.ok(lastState !== 'DISABLED');

  const presenceDir = path.resolve('src/hologram/presence');
  const files = [
    'privacyController.ts',
    'presenceRuntime.ts',
    'useDaisyPresence.ts',
    'faceDetectorVisionProvider.ts',
    'heuristicVisionProvider.ts',
    'daisySessionAdapter.ts',
  ];
  for (const file of files) {
    const source = readFileSync(path.join(presenceDir, file), 'utf8');
    assert.equal(source.includes('mediapipe'), false);
    assert.equal(source.includes('tensorflow'), false);
    assert.equal(source.includes('face-api'), false);
    assert.equal(/localStorage\.(setItem|getItem)/.test(source), false);
  }
  const privacySource = readFileSync(path.join(presenceDir, 'privacyController.ts'), 'utf8');
  assert.match(privacySource, /never uploads frames/);
  const adapterSource = readFileSync(path.join(presenceDir, 'daisySessionAdapter.ts'), 'utf8');
  assert.equal(adapterSource.includes('api.x.ai'), false);
  assert.equal(adapterSource.includes('openai.com'), false);

  const guide = readFileSync(path.resolve('src/components/SolvexHolographicGuide.tsx'), 'utf8');
  assert.match(guide, /Daisy is unavailable|DAISY_UNAVAILABLE_MESSAGE/);
  assert.match(guide, /Offline page guide \(not Daisy\)/);
  assert.match(guide, /voiceAdapter\.resolveUtterance/);
  assert.equal(guide.includes('speechSynthesis.speak'), false);
  const controls = readFileSync(path.resolve('src/components/DaisyPresenceControls.tsx'), 'utf8');
  assert.match(controls, /Camera \{cameraActive \? 'active'/);
  assert.match(controls, /Mic \{micActive \? 'active'/);
  assert.match(adapterSource, /voiceId !== 'F4'/);

  console.log('ALL SIMULATED DAISY PRIVACY AND BACKEND TESTS PASSED');
}

runTests().catch((error) => {
  console.error('TEST FAILURE:', error);
  process.exit(1);
});
