import assert from 'node:assert/strict';
import {
  DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
  buildNonprofitApplicationPayload,
  probeNonprofitApplicationEndpoint,
  resolveNonprofitApplicationEndpoint,
  submitNonprofitApplication,
  validateNonprofitApplication,
  type NonprofitApplicationFields,
} from '../nonprofitApplication';

const validFields: NonprofitApplicationFields = {
  organizationLegalName: 'Example Relief Foundation',
  country: 'us',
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
  assert.equal(
    resolveNonprofitApplicationEndpoint('uarefake.com', false),
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT
  );
  assert.equal(resolveNonprofitApplicationEndpoint('localhost', true), '/nonprofit-applications');

  const missing = validateNonprofitApplication({
    ...validFields,
    organizationLegalName: '',
    country: 'United States',
    consentAccepted: false,
  });
  assert.ok(missing.organizationLegalName);
  assert.ok(missing.country);
  assert.ok(missing.consentAccepted);

  const optionalWebsite = validateNonprofitApplication({ ...validFields, website: '' });
  assert.deepEqual(optionalWebsite, {});

  const payload = await buildNonprofitApplicationPayload(validFields);
  assert.equal(payload.country, 'US');
  assert.equal(payload.registrationId, '12-3456789');
  assert.equal(payload.companyWebsite, '');
  assert.equal('registrationOrTaxExemptId' in payload, false);
  assert.equal(payload.website, 'https://example.org');

  let posted: { method?: string; contentType?: string; body?: string } = {};
  const received = await submitNonprofitApplication(
    validFields,
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async (_input, init) => {
      posted = {
        method: init?.method,
        contentType: (init?.headers as Record<string, string>)['Content-Type'],
        body: String(init?.body ?? ''),
      };
      return new Response(
        JSON.stringify({
          accepted: true,
          applicationId: 'np-123',
          statusToken: 'token-123',
          status: 'SUBMITTED',
        }),
        { status: 202, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof fetch
  );
  assert.equal(posted.method, 'POST');
  assert.equal(posted.contentType, 'application/json');
  assert.match(posted.body ?? '', /"registrationId":"12-3456789"/);
  assert.equal(received.status, 'received');
  if (received.status === 'received') {
    assert.equal(received.applicationId, 'np-123');
  }

  const rejected = await submitNonprofitApplication(
    validFields,
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async () =>
      new Response(JSON.stringify({ accepted: false, state: 'INVALID_COUNTRY' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch
  );
  assert.equal(rejected.status, 'error');
  if (rejected.status === 'error') {
    assert.match(rejected.message, /INVALID_COUNTRY/);
    assert.match(rejected.message, /not received/i);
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

  const probed = await probeNonprofitApplicationEndpoint(
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async (_input, init) => {
      assert.equal(init?.method, 'OPTIONS');
      return new Response(null, { status: 204 });
    }) as typeof fetch
  );
  assert.equal(probed, 'open');

  const missingRoute = await probeNonprofitApplicationEndpoint(
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async () => new Response('missing', { status: 404 })) as typeof fetch
  );
  assert.equal(missingRoute, 'not_open');

  console.log('ALL NONPROFIT APPLICATION TESTS PASSED');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
