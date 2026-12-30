import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  DAISY_CANONICAL_PART1_AUDIO_FILE,
  DAISY_CANONICAL_PART2_AUDIO_URL,
  DAISY_CANONICAL_VOICE_F4,
  DAISY_CANONICAL_VOICE_ID,
  DAISY_CANONICAL_VOICE_SPEAK_URL,
  DAISY_LEGACY_PART1_AUDIO_FILE,
  DAISY_PART2_AUDIO_FILE,
  chunkDaisySpeechText,
  createDaisyCanonicalVoiceAdapter,
  defaultDaisyVoiceSpeakUrl,
} from '../daisyVoice';
import { DAISY_PART1_SCRIPT } from '../daisyPart1Script';

function wavBytes(): string {
  const bytes = new Uint8Array(48);
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) bytes[offset + i] = text.charCodeAt(i);
  };
  write(0, 'RIFF');
  write(8, 'WAVE');
  write(12, 'fmt ');
  bytes[16] = 16;
  bytes[20] = 1;
  bytes[22] = 1;
  bytes[24] = 0x44;
  bytes[25] = 0xac;
  bytes[34] = 16;
  write(36, 'data');
  bytes[40] = 4;
  return Buffer.from(bytes).toString('base64');
}

function wavArrayBuffer(): ArrayBuffer {
  const bytes = Uint8Array.from(Buffer.from(wavBytes(), 'base64'));
  return bytes.buffer;
}

function canonicalClient(overrides: Record<string, unknown> = {}) {
  return {
    speak: async (_text: string) => ({
      ok: true,
      profileId: DAISY_CANONICAL_VOICE_ID,
      provider: 'supertonic-3',
      voiceId: DAISY_CANONICAL_VOICE_F4,
      sampleRateHz: 44100,
      wavBytes: wavArrayBuffer(),
      fallbackVoice: null,
      ...overrides,
    }),
  };
}

function speakResponse(overrides: Record<string, unknown> = {}) {
  return new Response(
    JSON.stringify({
      ok: true,
      profileId: DAISY_CANONICAL_VOICE_ID,
      provider: 'supertonic-3',
      voiceId: DAISY_CANONICAL_VOICE_F4,
      contentType: 'audio/wav',
      audioBase64: wavBytes(),
      fallbackVoice: null,
      ...overrides,
    }),
    { status: 200, headers: { 'content-type': 'application/json' } }
  );
}

async function runTests() {
  assert.equal(defaultDaisyVoiceSpeakUrl('', false), DAISY_CANONICAL_VOICE_SPEAK_URL);
  assert.equal(
    DAISY_CANONICAL_VOICE_SPEAK_URL,
    'https://solvex-kinetic-120-clone.onrender.com/api/daisy/voice/speak'
  );
  assert.ok(DAISY_PART1_SCRIPT.startsWith("Welcome, I'm Daisy"));
  assert.ok(DAISY_PART1_SCRIPT.includes('Proof before purchase'));
  assert.ok(chunkDaisySpeechText(DAISY_PART1_SCRIPT).every((chunk) => chunk.length <= 420));
  assert.ok(chunkDaisySpeechText(DAISY_PART1_SCRIPT).length > 1);

  const adapter = createDaisyCanonicalVoiceAdapter({
    preferCommittedPart1: false,
    clientLoader: async () => canonicalClient(),
  });

  const spoken = await adapter.resolveUtterance('Canonical reply');
  assert.equal(spoken.kind, 'canonical-audio');
  if (spoken.kind === 'canonical-audio') {
    assert.match(spoken.audioUrl, /^blob:/);
    spoken.revoke?.();
  }

  const sources = await adapter.resolveWalkthroughSources();
  assert.deepEqual(sources.playOrder, ['part1', 'part2']);
  assert.equal(sources.part1Canonical, true);
  assert.equal(sources.part1Unavailable, false);
  assert.match(sources.part1Url, /^blob:/);
  assert.equal(sources.part2Url, DAISY_CANONICAL_PART2_AUDIO_URL);
  assert.equal(sources.part2FileName, DAISY_PART2_AUDIO_FILE);
  sources.revokePart1?.();

  const unavailableAdapter = createDaisyCanonicalVoiceAdapter({
    preferCommittedPart1: false,
    clientLoader: async () => { throw new Error('HTTP 503 DAISY_CANONICAL_VOICE_UNAVAILABLE'); },
  });
  const failed = await unavailableAdapter.resolveUtterance('Still show text');
  assert.equal(failed.kind, 'unavailable');
  if (failed.kind === 'unavailable') {
    assert.match(failed.reason, /speech synthesis is not used/i);
    assert.match(failed.reason, /HTTP 503/);
    assert.match(failed.reason, /DAISY_CANONICAL_VOICE_UNAVAILABLE/);
  }

  const badGatewayAdapter = createDaisyCanonicalVoiceAdapter({
    preferCommittedPart1: false,
    clientLoader: async () => { throw new Error('HTTP 502 upstream unavailable'); },
  });
  const badGateway = await badGatewayAdapter.resolveUtterance('Still show text');
  assert.equal(badGateway.kind, 'unavailable');
  if (badGateway.kind === 'unavailable') {
    assert.match(badGateway.reason, /HTTP 502/);
    assert.match(badGateway.reason, /speech synthesis is not used/i);
  }
  const failedSources = await unavailableAdapter.resolveWalkthroughSources();
  assert.equal(failedSources.part1Unavailable, true);
  assert.equal(failedSources.part1Url, '');

  const wrongVoice = createDaisyCanonicalVoiceAdapter({
    preferCommittedPart1: false,
    clientLoader: async () => canonicalClient({ voiceId: 'nova' }),
  });
  const rejected = await wrongVoice.resolveUtterance('Do not play another voice');
  assert.equal(rejected.kind, 'unavailable');

  const guideSource = readFileSync(
    path.resolve('src/components/SolvexHolographicGuide.tsx'),
    'utf8'
  );
  assert.equal(guideSource.includes('speechSynthesis.speak'), false);
  assert.equal(guideSource.includes('SpeechSynthesisUtterance'), false);
  assert.equal(guideSource.includes(DAISY_LEGACY_PART1_AUDIO_FILE), false);
  assert.match(guideSource, /attachAudioAnalyser/);
  assert.match(
    guideSource,
    /for-those-of-you-visiting-to-explore-a-ttsmaker\.app_3aacebb3\.wav|DAISY_CANONICAL_PART2_AUDIO_URL/
  );
  assert.equal(
    existsSync(path.resolve('public/assets/aistudio', DAISY_LEGACY_PART1_AUDIO_FILE)),
    true
  );
  assert.equal(DAISY_CANONICAL_PART1_AUDIO_FILE.endsWith('.wav'), true);

  console.log('ALL DAISY CANONICAL VOICE ADAPTER TESTS PASSED');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
