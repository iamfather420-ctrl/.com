/**
 * SIMULATED tests. Deterministic state-machine inputs. Not real-device checks.
 */
import assert from 'node:assert/strict';
import {
  DAISY_CONVERSATION_STATES,
  DaisyConversationStateMachine,
} from '../index';

function runTests() {
  assert.deepEqual([...DAISY_CONVERSATION_STATES], [
    'DISABLED',
    'PERMISSION_REQUIRED',
    'IDLE',
    'PRESENCE_DETECTED',
    'ATTENTION_DETECTED',
    'SPEECH_INTENT_DETECTED',
    'LISTENING',
    'PROCESSING',
    'RESPONDING',
    'TURN_HANDOFF',
    'WAITING_FOR_USER',
    'TEMPORARILY_UNAVAILABLE',
    'ERROR',
  ]);

  const machine = new DaisyConversationStateMachine({
    presenceHoldMs: 0,
    attentionHoldMs: 0,
    lookAwayGraceMs: 50,
    turnHandoffMs: 20,
  });

  assert.equal(machine.snapshot().state, 'DISABLED');
  machine.dispatch({ type: 'ENABLE', nowMs: 0 });
  assert.equal(machine.snapshot().state, 'IDLE');

  machine.dispatch({ type: 'PERMISSIONS_REQUIRED', nowMs: 1 });
  assert.equal(machine.snapshot().state, 'PERMISSION_REQUIRED');
  machine.dispatch({ type: 'PERMISSIONS_GRANTED', nowMs: 2 });
  assert.equal(machine.snapshot().state, 'IDLE');

  machine.dispatch({ type: 'PRESENCE', nowMs: 10, confidence: 0.8 });
  assert.equal(machine.snapshot().state, 'PRESENCE_DETECTED');

  machine.dispatch({ type: 'ATTENTION', nowMs: 20, confidence: 0.7 });
  assert.equal(machine.snapshot().state, 'ATTENTION_DETECTED');

  machine.dispatch({ type: 'SPEECH_INTENT', nowMs: 30, confidence: 0.75 });
  assert.equal(machine.snapshot().state, 'SPEECH_INTENT_DETECTED');

  machine.dispatch({ type: 'LISTEN_START', nowMs: 40 });
  assert.equal(machine.snapshot().state, 'LISTENING');

  machine.dispatch({ type: 'UTTERANCE_ENDPOINT', nowMs: 50 });
  assert.equal(machine.snapshot().state, 'PROCESSING');

  machine.dispatch({ type: 'RESPONSE_READY', nowMs: 60 });
  assert.equal(machine.snapshot().state, 'RESPONDING');

  machine.dispatch({ type: 'RESPONSE_DONE', nowMs: 70 });
  assert.equal(machine.snapshot().state, 'TURN_HANDOFF');

  machine.dispatch({ type: 'TICK', nowMs: 100 });
  assert.equal(machine.snapshot().state, 'WAITING_FOR_USER');

  machine.dispatch({ type: 'LISTEN_START', nowMs: 110 });
  assert.equal(machine.snapshot().state, 'LISTENING');

  machine.dispatch({ type: 'UTTERANCE_ENDPOINT', nowMs: 120 });
  machine.dispatch({ type: 'RESPONSE_READY', nowMs: 130 });
  machine.dispatch({ type: 'BARGE_IN', nowMs: 140 });
  assert.equal(machine.snapshot().state, 'LISTENING');

  machine.dispatch({ type: 'ATTENTION_LOST', nowMs: 150 });
  assert.equal(machine.snapshot().state, 'LISTENING', 'brief look-away must not end listening');

  machine.dispatch({ type: 'BACKEND_UNAVAILABLE', nowMs: 160, message: 'Daisy is unavailable.' });
  assert.equal(machine.snapshot().state, 'TEMPORARILY_UNAVAILABLE');
  machine.dispatch({ type: 'BACKEND_RECOVERED', nowMs: 170 });
  assert.equal(machine.snapshot().state, 'IDLE');

  machine.dispatch({ type: 'ERROR', nowMs: 180, message: 'sensor failure' });
  assert.equal(machine.snapshot().state, 'ERROR');
  machine.dispatch({ type: 'RECOVER', nowMs: 190 });
  assert.equal(machine.snapshot().state, 'IDLE');

  machine.dispatch({ type: 'PUSH_TO_TALK', nowMs: 200 });
  assert.equal(machine.snapshot().state, 'LISTENING');
  machine.dispatch({ type: 'TEXT_SUBMIT', nowMs: 210 });
  assert.equal(machine.snapshot().state, 'PROCESSING');

  machine.dispatch({ type: 'PAGE_HIDE', nowMs: 220 });
  assert.equal(machine.snapshot().state, 'DISABLED');

  machine.dispatch({ type: 'ENABLE', nowMs: 230 });
  machine.dispatch({ type: 'PERMISSIONS_DENIED', nowMs: 240 });
  assert.equal(machine.snapshot().state, 'PERMISSION_REQUIRED');
  machine.dispatch({ type: 'TEXT_SUBMIT', nowMs: 250 });
  assert.equal(machine.snapshot().state, 'PROCESSING', 'text input remains available after permission denial');

  const started = performance.now();
  const timed = new DaisyConversationStateMachine({ presenceHoldMs: 0, attentionHoldMs: 0 });
  timed.dispatch({ type: 'ENABLE', nowMs: 0 });
  for (let i = 0; i < 2000; i += 1) {
    timed.dispatch({ type: 'PRESENCE', nowMs: i, confidence: 0.8 });
    timed.dispatch({ type: 'TICK', nowMs: i });
  }
  const elapsed = performance.now() - started;
  const perTick = elapsed / 4000;
  assert.ok(perTick < 100, `SIMULATED state processing ${perTick.toFixed(3)} ms exceeds 100 ms target`);
  console.log(`SIMULATED state-processing latency: ${perTick.toFixed(4)} ms/event over 4000 events`);
  console.log('ALL SIMULATED DAISY PRESENCE STATE MACHINE TESTS PASSED');
}

runTests();
