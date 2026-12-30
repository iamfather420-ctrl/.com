import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  DAISY_CANONICAL_PART2_AUDIO_URL,
  DAISY_DEFAULT_PART1_AUDIO_URL,
  DAISY_PART1_AUDIO_FILE,
  DAISY_PART2_AUDIO_FILE,
  createDaisyCanonicalVoiceAdapter,
} from '../daisyVoice';

async function runTests() {
  const adapter = createDaisyCanonicalVoiceAdapter();
  const sources = await adapter.resolveWalkthroughSources();

  assert.deepEqual(sources.playOrder, ['part1', 'part2']);
  assert.equal(sources.part1Url, DAISY_DEFAULT_PART1_AUDIO_URL);
  assert.equal(sources.part1FileName, DAISY_PART1_AUDIO_FILE);
  assert.equal(sources.part1Canonical, false);
  assert.equal(sources.part1PendingCanonicalReplacement, true);
  assert.equal(sources.part2Url, DAISY_CANONICAL_PART2_AUDIO_URL);
  assert.equal(sources.part2FileName, DAISY_PART2_AUDIO_FILE);
  assert.equal(sources.part2Canonical, true);
  assert.equal(adapter.canonicalReferenceAudioUrl, DAISY_CANONICAL_PART2_AUDIO_URL);

  const unavailable = await adapter.resolveUtterance('Hello from Daisy');
  assert.equal(unavailable.kind, 'unavailable');
  if (unavailable.kind === 'unavailable') {
    assert.match(unavailable.reason, /canonical Daisy audio/i);
    assert.match(unavailable.reason, /speech synthesis is not used/i);
  }

  const swapped = createDaisyCanonicalVoiceAdapter({
    part1AudioUrl: 'https://example.test/daisy-part1-canonical.wav',
    part1IsCanonicalReplacement: true,
  });
  const swappedSources = await swapped.resolveWalkthroughSources();
  assert.equal(swappedSources.part1Url, 'https://example.test/daisy-part1-canonical.wav');
  assert.equal(swappedSources.part1Canonical, true);
  assert.equal(swappedSources.part1PendingCanonicalReplacement, false);
  assert.equal(swappedSources.part2Canonical, true);

  const endpointAdapter = createDaisyCanonicalVoiceAdapter({
    endpointUrl: 'https://example.test/canonical-voice',
    fetchImpl: (async (input, init) => {
      const method = (init?.method ?? 'GET').toUpperCase();
      if (method === 'GET') {
        return new Response(
          JSON.stringify({
            walkthroughPart1AudioUrl: 'https://cdn.example.test/part1-canonical.wav',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ audioUrl: 'https://cdn.example.test/reply.wav' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch,
  });

  const endpointSources = await endpointAdapter.resolveWalkthroughSources();
  assert.equal(endpointSources.part1Url, 'https://cdn.example.test/part1-canonical.wav');
  assert.equal(endpointSources.part1Canonical, true);
  assert.equal(endpointSources.part2Url, DAISY_CANONICAL_PART2_AUDIO_URL);

  const spoken = await endpointAdapter.resolveUtterance('Canonical reply');
  assert.equal(spoken.kind, 'canonical-audio');
  if (spoken.kind === 'canonical-audio') {
    assert.equal(spoken.audioUrl, 'https://cdn.example.test/reply.wav');
  }

  const failingEndpoint = createDaisyCanonicalVoiceAdapter({
    endpointUrl: 'https://example.test/canonical-voice',
    fetchImpl: (async () => new Response('nope', { status: 503 })) as typeof fetch,
  });
  const failed = await failingEndpoint.resolveUtterance('Still show text');
  assert.equal(failed.kind, 'unavailable');

  const guideSource = readFileSync(
    path.resolve('src/components/SolvexHolographicGuide.tsx'),
    'utf8'
  );
  assert.equal(guideSource.includes('speechSynthesis.speak'), false);
  assert.equal(guideSource.includes('SpeechSynthesisUtterance'), false);
  assert.match(guideSource, /daisy_part1_matched\.mp3|DAISY_DEFAULT_PART1_AUDIO_URL/);
  assert.match(
    guideSource,
    /for-those-of-you-visiting-to-explore-a-ttsmaker\.app_3aacebb3\.wav|DAISY_CANONICAL_PART2_AUDIO_URL/
  );

  console.log('ALL DAISY CANONICAL VOICE ADAPTER TESTS PASSED');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
