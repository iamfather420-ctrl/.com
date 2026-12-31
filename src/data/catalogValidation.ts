import type { MarketplaceProduct } from './catalog';

/**
 * Public catalog contract from Full-Build:
 * GET /api/enterprise/marketplace/catalog returns only listings that are
 * PUBLISHED, product-correctness VERIFIED, and priced. The HTTP projection
 * always sets availability "available", approvedForCommercialRelease true,
 * and execution_authorized false.
 */
export const AUTHORITATIVE_PUBLISHED_CATALOG_STATE = 'AUTHORITATIVE_PUBLISHED_CATALOG';

const SHA256_HEX = /^[a-f0-9]{64}$/;

export interface AuthoritativeCatalogProduct extends MarketplaceProduct {
  artifactSha256: string;
  evidenceBundleSha256: string;
  publishedAt: string;
  solutionJobId: string;
}

export function isAuthoritativePublishedCatalogProduct(
  value: unknown
): value is AuthoritativeCatalogProduct {
  if (!value || typeof value !== 'object') return false;
  const product = value as Partial<AuthoritativeCatalogProduct>;
  return (
    typeof product.id === 'string' &&
    product.id.length > 0 &&
    typeof product.slug === 'string' &&
    product.slug.length > 0 &&
    typeof product.name === 'string' &&
    product.name.length > 0 &&
    typeof product.category === 'string' &&
    product.category.length > 0 &&
    typeof product.shortDescription === 'string' &&
    typeof product.description === 'string' &&
    Number.isSafeInteger(product.priceCents) &&
    Number(product.priceCents) > 0 &&
    product.currency === 'USD' &&
    typeof product.artifactSha256 === 'string' &&
    SHA256_HEX.test(product.artifactSha256) &&
    typeof product.evidenceBundleSha256 === 'string' &&
    SHA256_HEX.test(product.evidenceBundleSha256) &&
    product.availability === 'available' &&
    product.approvedForCommercialRelease === true &&
    typeof product.purpose === 'string' &&
    typeof product.problemAddressed === 'string' &&
    Array.isArray(product.capabilities) &&
    Array.isArray(product.features) &&
    Array.isArray(product.compatibility) &&
    typeof product.publishedAt === 'string' &&
    product.publishedAt.length > 0 &&
    typeof product.solutionJobId === 'string' &&
    product.solutionJobId.length > 0
  );
}

export function parseAuthoritativePublishedCatalog(
  payload: unknown
): AuthoritativeCatalogProduct[] {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Authoritative catalog envelope is invalid.');
  }
  const envelope = payload as {
    state?: unknown;
    products?: unknown;
    execution_authorized?: unknown;
    persistence?: unknown;
  };
  if (
    envelope.state !== AUTHORITATIVE_PUBLISHED_CATALOG_STATE ||
    envelope.execution_authorized !== false ||
    !Array.isArray(envelope.products)
  ) {
    throw new Error('Authoritative catalog envelope is invalid.');
  }
  // A reported unavailable persistence layer must not expose products.
  if (envelope.persistence !== undefined && envelope.persistence !== 'READY') return [];
  return envelope.products.filter(isAuthoritativePublishedCatalogProduct);
}
