import assert from 'node:assert/strict';
import {
  isAuthoritativePublishedCatalogProduct,
  parseAuthoritativePublishedCatalog,
} from '../catalogValidation';

const publishedProduct = {
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'solvex-11111111',
  name: 'Verified listing',
  category: 'A Newly Published Category',
  shortDescription: 'Short description for a published listing.',
  description: 'A published listing that completed product-correctness verification and pricing.',
  priceCents: 2500,
  currency: 'USD',
  artifactSha256: 'a'.repeat(64),
  evidenceBundleSha256: 'b'.repeat(64),
  availability: 'available',
  approvedForCommercialRelease: true,
  purpose: 'Purpose-built software generated from a tenant-submitted problem.',
  problemAddressed: 'A published listing that completed product-correctness verification and pricing.',
  capabilities: [],
  features: [],
  compatibility: [],
  publishedAt: '2026-12-30T00:00:00.000Z',
  solutionJobId: '22222222-2222-4222-8222-222222222222',
};

function runTests() {
  const empty = parseAuthoritativePublishedCatalog({
    state: 'AUTHORITATIVE_PUBLISHED_CATALOG',
    products: [],
    execution_authorized: false,
  });
  assert.deepEqual(empty, []);

  const accepted = parseAuthoritativePublishedCatalog({
    state: 'AUTHORITATIVE_PUBLISHED_CATALOG',
    products: [publishedProduct],
    execution_authorized: false,
  });
  assert.equal(accepted.length, 1);
  assert.equal(accepted[0]?.category, 'A Newly Published Category');

  assert.equal(
    isAuthoritativePublishedCatalogProduct({
      ...publishedProduct,
      priceCents: 0,
    }),
    false
  );
  assert.equal(
    isAuthoritativePublishedCatalogProduct({
      ...publishedProduct,
      artifactSha256: 'not-a-digest',
    }),
    false
  );
  assert.equal(
    isAuthoritativePublishedCatalogProduct({
      ...publishedProduct,
      approvedForCommercialRelease: false,
    }),
    false
  );

  assert.throws(() =>
    parseAuthoritativePublishedCatalog({
      state: 'AUTHORITATIVE_PUBLISHED_CATALOG',
      products: [publishedProduct],
      execution_authorized: true,
    })
  );
  assert.throws(() =>
    parseAuthoritativePublishedCatalog({
      state: 'AUTHORITATIVE_CATALOG_UNAVAILABLE',
      products: [],
      execution_authorized: false,
    })
  );

  for (const persistence of ['MARKETPLACE_PERSISTENCE_MIGRATION_PENDING', 'UNKNOWN', null]) {
    assert.deepEqual(parseAuthoritativePublishedCatalog({
      state: 'AUTHORITATIVE_PUBLISHED_CATALOG',
      products: [publishedProduct],
      execution_authorized: false,
      persistence,
    }), []);
  }
  assert.equal(parseAuthoritativePublishedCatalog({
    state: 'AUTHORITATIVE_PUBLISHED_CATALOG',
    products: [publishedProduct],
    execution_authorized: false,
    persistence: 'READY',
  }).length, 1);

  const mixed = parseAuthoritativePublishedCatalog({
    state: 'AUTHORITATIVE_PUBLISHED_CATALOG',
    products: [
      publishedProduct,
      { ...publishedProduct, id: 'draft', priceCents: null },
    ],
    execution_authorized: false,
  });
  assert.equal(mixed.length, 1);

  console.log('ALL AUTHORITATIVE CATALOG VALIDATION TESTS PASSED');
}

runTests();
