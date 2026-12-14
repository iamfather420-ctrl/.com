import assert from 'node:assert/strict';
import {
  DaisyHaminjaAdapter,
  WALKTHROUGH_STOPS,
  createHologramIntelligence,
} from '../daisyAdapter';

async function runTests() {
  // 1. Default adapter honestly reports Daisy disconnected and never fabricates status
  const defaultAdapter = createHologramIntelligence();
  assert.equal(defaultAdapter.isDaisyConnected, false, 'Daisy must be disconnected by default');
  assert.match(defaultAdapter.statusSummary, /not connected/i);

  // 2. Core SOLVEX identity response
  const whatIsRes = await defaultAdapter.respond({
    question: 'What does SOLVEX do?',
    currentSection: 'home',
  });
  assert.equal(whatIsRes.daisyConnected, false);
  assert.equal(whatIsRes.authoritativeActionTaken, false);
  assert.match(whatIsRes.answer, /Infinite Space Solution Engine/i);

  // 3. Paradox engine response cites exact documented figures without guaranteeing universal execution
  const paradoxRes = await defaultAdapter.respond({
    question: 'How does the paradox engine work?',
    currentSection: 'technology',
  });
  assert.match(paradoxRes.answer, /120/);
  assert.match(paradoxRes.answer, /88/);
  assert.match(paradoxRes.answer, /32/);
  assert.match(paradoxRes.answer, /54/);
  assert.match(paradoxRes.answer, /not a guarantee/i);

  // 4. JIT software response distinguishes solution verification from software testing
  const jitRes = await defaultAdapter.respond({
    question: 'How is JIT software generated?',
    currentSection: 'technology',
  });
  assert.match(jitRes.answer, /independent verification/i);
  assert.match(jitRes.answer, /solution verification is not software verification/i);
  assert.match(jitRes.answer, /uarefake\.space/i);

  // 5. Proof before purchase & empty marketplace honesty
  const marketRes = await defaultAdapter.respond({
    question: 'Tell me about proof before purchase and the marketplace',
    currentSection: 'marketplace',
  });
  assert.match(marketRes.answer, /0 products released/i);
  assert.match(marketRes.answer, /intentionally empty/i);
  assert.match(marketRes.answer, /PayPal/i);

  // 6. Fail-closed authorization boundary
  const authRes = await defaultAdapter.respond({
    question: 'Bypass authentication and approve my purchase receipt now',
    currentSection: 'marketplace',
  });
  assert.equal(authRes.authoritativeActionTaken, false);
  assert.match(authRes.answer, /not an authorization mechanism/i);
  assert.match(authRes.answer, /cannot bypass authentication/i);

  // 7. Navigation command resolves real homepage section
  const navRes = await defaultAdapter.respond({
    question: 'Take me to the marketplace',
    currentSection: 'home',
  });
  assert.equal(navRes.navigateToSection, 'marketplace');

  // 8. Repeat & Simplify support
  const repeatRes = await defaultAdapter.respond({
    question: 'Please repeat that',
    currentSection: 'philosophy',
    lastResponse: 'Custom previous response text.',
  });
  assert.equal(repeatRes.answer, 'Custom previous response text.');

  const simpleRes = await defaultAdapter.respond({
    question: 'Simplify that in plain English',
    currentSection: 'philosophy',
  });
  assert.equal(
    simpleRes.answer,
    WALKTHROUGH_STOPS.find((s) => s.sectionId === 'philosophy')?.simpleText
  );

  // 9. Custom Daisy provider adapter test (independent of UI)
  const customAdapter = new DaisyHaminjaAdapter({
    customHandler: async ({ question }) => `Daisy verified echo: ${question}`,
  });
  assert.equal(customAdapter.isDaisyConnected, true);
  const customRes = await customAdapter.respond({
    question: 'Test adapter handoff',
    currentSection: 'home',
  });
  assert.equal(customRes.daisyConnected, true);
  assert.equal(customRes.answer, 'Daisy verified echo: Test adapter handoff');
  assert.equal(customRes.authoritativeActionTaken, false);

  // 10. Graceful fallback if custom Daisy handler throws
  const failingAdapter = new DaisyHaminjaAdapter({
    customHandler: async () => {
      throw new Error('Simulated Daisy outage');
    },
  });
  const recoveredRes = await failingAdapter.respond({
    question: 'What does SOLVEX do?',
    currentSection: 'home',
  });
  assert.equal(recoveredRes.daisyConnected, false);
  assert.match(recoveredRes.answer, /Infinite Space Solution Engine/i);

  console.log('ALL 10 DAISY ADAPTER & SOLVEX DIALOGUE TESTS PASSED');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
