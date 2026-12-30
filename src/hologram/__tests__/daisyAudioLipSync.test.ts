import assert from 'node:assert/strict';
import {
  IDLE_VOCAL_FEATURES,
  isAudioElementPlaying,
  vocalFeaturesFromTimeDomain,
} from '../daisyAudioLipSync';

function runTests() {
  assert.equal(isAudioElementPlaying(null), false);
  assert.equal(isAudioElementPlaying({ paused: true, ended: false }), false);
  assert.equal(isAudioElementPlaying({ paused: false, ended: true }), false);
  assert.equal(isAudioElementPlaying({ paused: false, ended: false }), true);

  const silent = new Uint8Array(32).fill(128);
  assert.deepEqual(vocalFeaturesFromTimeDomain(silent), IDLE_VOCAL_FEATURES);

  const loud = new Uint8Array(32);
  for (let i = 0; i < loud.length; i += 1) {
    loud[i] = i % 2 === 0 ? 200 : 40;
  }
  const features = vocalFeaturesFromTimeDomain(loud);
  assert.ok(features.jawOpen > 0.2);
  assert.ok(features.vocalEnergy > 0.2);
  assert.ok(features.lipWidth > IDLE_VOCAL_FEATURES.lipWidth);

  console.log('ALL DAISY AUDIO LIP-SYNC TESTS PASSED');
}

runTests();
