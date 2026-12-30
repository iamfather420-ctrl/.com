import assert from 'node:assert/strict';
import {
  DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
  probeNonprofitApplicationEndpoint,
  submitNonprofitApplication,
  validateNonprofitApplication,
  type NonprofitApplicationFields,
} from '../nonprofitApplication';

const validFields: NonprofitApplicationFields = {
  organizationLegalName: 'Example Relief Foundation',
  country: 'United States',
  registrationOrTaxExemptId: '12-3456789',
  website: 'https://example.org',
  contactName: 'Alex Rivera',
  contactEmail: 'alex@example.org',
  missionSummary: 'We provide community relief services and public-interest programs.',
  intendedUse: 'We intend to use SOLVEX to review operational problems before any software work.',
  consentAccepted: true,
  proofDocument: null,
  websiteTrap: '',
};

async function runTests() {
  assert.equal(
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    'https://solvex-kinetic-120-clone.onrender.com/public/nonprofit-applications'
  );

  const missing = validateNonprofitApplication({
    ...validFields,
    organizationLegalName: '',
    website: '',
    consentAccepted: false,
  });
  assert.ok(missing.organizationLegalName);
  assert.ok(missing.website);
  assert.ok(missing.consentAccepted);

  const valid = validateNonprofitApplication(validFields);
  assert.deepEqual(valid, {});

  const notOpen = await submitNonprofitApplication(
    validFields,
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async () => new Response('Cannot POST', { status: 404 })) as typeof fetch
  );
  assert.equal(notOpen.status, 'not_open');
  if (notOpen.status === 'not_open') {
    assert.match(notOpen.message, /open soon/i);
    assert.match(notOpen.message, /not received/i);
  }

  const fakeSuccess = await submitNonprofitApplication(
    validFields,
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async () =>
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch
  );
  assert.equal(fakeSuccess.status, 'error');

  const received = await submitNonprofitApplication(
    validFields,
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async () =>
      new Response(JSON.stringify({ accepted: true, applicationId: 'np-123' }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch
  );
  assert.equal(received.status, 'received');
  if (received.status === 'received') {
    assert.equal(received.applicationId, 'np-123');
  }

  const probed = await probeNonprofitApplicationEndpoint(
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async () => new Response('missing', { status: 404 })) as typeof fetch
  );
  assert.equal(probed, 'not_open');

  const corsBlocked = await probeNonprofitApplicationEndpoint(
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch
  );
  assert.equal(corsBlocked, 'not_open');

  const corsSubmit = await submitNonprofitApplication(
    validFields,
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch
  );
  assert.equal(corsSubmit.status, 'not_open');

  console.log('ALL NONPROFIT APPLICATION TESTS PASSED');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
