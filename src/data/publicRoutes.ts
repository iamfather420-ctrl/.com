type LegalDocumentId = 'privacy' | 'terms' | 'refund' | 'license';

export type PublicRoute =
  | { kind: 'legal'; document: LegalDocumentId }
  | { kind: 'product'; slug: string | null }
  | { kind: 'store' };

const LEGAL = ['privacy', 'terms', 'refund', 'license'] as const;

function validSlug(slug: string | null): string | null {
  if (!slug || slug.length > 200 || slug === '.' || slug === '..') return null;
  if (/[\/\\\u0000-\u001f\u007f]/.test(slug)) return null;
  return slug;
}

export function publicProductPath(slug: string): string {
  // An explicit static HTML file works on Render without a dashboard rewrite.
  return '/product.html?slug=' + encodeURIComponent(slug);
}

export function resolvePublicRoute(pathname: string, search = ''): PublicRoute | null {
  const path = pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '') || '/';
  for (const document of LEGAL) {
    if (path === '/' + document || path === '/' + document + '.html') {
      return { kind: 'legal', document };
    }
  }
  if (path === '/store' || path === '/store.html') return { kind: 'store' };
  const prefix = '/marketplace/products/';
  if (path.startsWith(prefix)) {
    try {
      return { kind: 'product', slug: validSlug(decodeURIComponent(path.slice(prefix.length))) };
    } catch {
      return { kind: 'product', slug: null };
    }
  }
  const query = new URLSearchParams(search);
  if (path === '/product.html' || (path === '/' && query.has('product'))) {
    const values = query.getAll('product').concat(query.getAll('slug'));
    return { kind: 'product', slug: values.length === 1 ? validSlug(values[0]) : null };
  }
  return null;
}

export function findPublishedProduct<T extends { slug: string }>(
  products: readonly T[],
  slug: string
): T | null {
  const matches = products.filter((product) => product.slug === slug);
  return matches.length === 1 ? matches[0] : null;
}
