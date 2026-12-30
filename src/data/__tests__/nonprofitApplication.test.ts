import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
  NONPROFIT_RECEIPT_STORAGE_KEY,
  buildNonprofitApplicationPayload,
  buildNonprofitStatusUrl,
  fetchNonprofitApplicationStatus,
  loadNonprofitApplicationReceipt,
  nextNonprofitStatusPollDelayMs,
  probeNonprofitApplicationEndpoint,
  resolveNonprofitApplicationEndpoint,
  saveNonprofitApplicationReceipt,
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

  assert.equal(nextNonprofitStatusPollDelayMs(0), 2000);
  assert.equal(nextNonprofitStatusPollDelayMs(1), 4000);
  assert.equal(nextNonprofitStatusPollDelayMs(2), 8000);
  assert.equal(nextNonprofitStatusPollDelayMs(3), 16000);
  assert.equal(nextNonprofitStatusPollDelayMs(4), 30000);
  assert.equal(nextNonprofitStatusPollDelayMs(8), 30000);

  const statusUrl = buildNonprofitStatusUrl(
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    'app-123',
    'secret-token'
  );
  assert.equal(
    statusUrl,
    'https://solvex-kinetic-120-clone.onrender.com/public/nonprofit-applications/app-123/status?statusToken=secret-token'
  );
  assert.equal(
    buildNonprofitStatusUrl('/nonprofit-applications', 'app-123', 'secret-token'),
    '/nonprofit-applications/app-123/status?statusToken=secret-token'
  );

  let statusRequest = '';
  const liveStatus = await fetchNonprofitApplicationStatus(
    { applicationId: 'app-123', statusToken: 'secret-token' },
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async (input) => {
      statusRequest = String(input);
      return new Response(
        JSON.stringify({
          applicationId: 'app-123',
          status: 'SUBMITTED',
          reviewReason: null,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }) as typeof fetch
  );
  assert.equal(statusRequest.includes('statusToken=secret-token'), true);
  assert.equal(liveStatus.ok, true);
  if (liveStatus.ok) {
    assert.equal(liveStatus.status, 'SUBMITTED');
    assert.equal(liveStatus.applicationId, 'app-123');
  }

  const rejectedStatus = await fetchNonprofitApplicationStatus(
    { applicationId: 'app-123', statusToken: 'secret-token' },
    DEFAULT_NONPROFIT_APPLICATION_ENDPOINT,
    (async () =>
      new Response(
        JSON.stringify({
          applicationId: 'app-123',
          status: 'REJECTED',
          reviewReason: 'Registration could not be confirmed.',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )) as typeof fetch
  );
  assert.equal(rejectedStatus.ok, true);
  if (rejectedStatus.ok) {
    assert.equal(rejectedStatus.status, 'REJECTED');
    assert.equal(rejectedStatus.reviewReason, 'Registration could not be confirmed.');
  }

  const memory = new Map<string, string>();
  const storage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
  };
  saveNonprofitApplicationReceipt(
    { applicationId: 'app-123', statusToken: 'secret-token' },
    storage
  );
  assert.equal(memory.has(NONPROFIT_RECEIPT_STORAGE_KEY), true);
  assert.deepEqual(loadNonprofitApplicationReceipt(storage), {
    applicationId: 'app-123',
    statusToken: 'secret-token',
  });

  const section = readFileSync(
    path.resolve('src/components/NonprofitApplicationSection.tsx'),
    'utf8'
  );
  assert.equal(section.includes('{receipt.statusToken}'), false);
  assert.equal(section.includes('{result.statusToken}'), false);
  assert.equal(/Receipt:.*statusToken/.test(section), false);
  assert.equal(section.includes('window.location'), false);
  assert.equal(section.includes('console.log'), false);
  assert.match(section, /fetchNonprofitApplicationStatus/);
  assert.match(section, /loadNonprofitApplicationReceipt/);
  assert.match(section, /nextNonprofitStatusPollDelayMs/);

  const viteConfig = readFileSync(path.resolve('vite.config.ts'), 'utf8');
  assert.match(
    viteConfig,
    /proxyPath\.replace\(\/\^\\\/nonprofit-applications\/, '\/public\/nonprofit-applications'\)/
  );

  console.log('ALL NONPROFIT APPLICATION TESTS PASSED');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
