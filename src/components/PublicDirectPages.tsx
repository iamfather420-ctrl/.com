import { useEffect, useState } from 'react';
import { LegalDocument, type LegalDocumentId } from './LegalModal';
import { formatPrice } from '../data/catalog';
import {
  parseAuthoritativePublishedCatalog,
  type AuthoritativeCatalogProduct,
} from '../data/catalogValidation';
import {
  resolvePublicRoute,
  publicProductPath,
  findPublishedProduct,
  type PublicRoute,
} from '../data/publicRoutes';

const TITLES: Record<LegalDocumentId, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  refund: 'Refund Policy',
  license: 'License',
};

function ProductPage({ slug }: { slug: string | null }) {
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable' | 'pending'>(
    slug ? 'loading' : 'ready'
  );
  const [product, setProduct] = useState<AuthoritativeCatalogProduct | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!slug) return;
    const controller = new AbortController();
    setState('loading');
    setProduct(null);
    const endpoint =
      import.meta.env?.VITE_SOLVEX_MARKETPLACE_CATALOG_URL?.trim() ||
      'https://solvex-kinetic-120-clone.onrender.com/api/enterprise/marketplace/catalog';
    void (async () => {
      try {
        const response = await fetch(endpoint, {
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Catalog unavailable');
        const payload = await response.json();
        const products = parseAuthoritativePublishedCatalog(payload);
        if (controller.signal.aborted) return;
        const found = findPublishedProduct(products, slug);
        setProduct(found);
        setState(
          !found && payload.persistence === 'MARKETPLACE_PERSISTENCE_MIGRATION_PENDING'
            ? 'pending'
            : 'ready'
        );
      } catch {
        if (!controller.signal.aborted) setState('unavailable');
      }
    })();
    return () => controller.abort();
  }, [slug, attempt]);

  if (state === 'loading') return <p role="status">Loading the published product…</p>;
  if (!product) {
    const retryable = state === 'unavailable' || state === 'pending';
    return (
      <section aria-live="polite">
        <h1 className="text-3xl font-semibold text-white">
          {retryable ? 'Product details are temporarily unavailable.' : 'Product not found.'}
        </h1>
        <p className="mt-4 leading-7">
          {state === 'pending'
            ? 'Persistent marketplace storage is not ready. No product is being offered from this page.'
            : state === 'unavailable'
              ? 'The authoritative published catalog could not be loaded. No product is being offered from this page.'
              : 'This link does not match a product in the authoritative published catalog.'}
        </p>
        {retryable && (
          <button
            type="button"
            className="mt-5 rounded-md border border-cyan-400/40 px-4 py-2 text-cyan-200"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </button>
        )}
      </section>
    );
  }

  const groups: [string, unknown[]][] = [
    ['Capabilities', product.capabilities],
    ['Features', product.features],
    ['Compatibility', product.compatibility],
  ];
  return (
    <article>
      <p className="text-sm text-cyan-300">{product.category}</p>
      <h1 className="mt-2 text-3xl font-semibold text-white">{product.name}</h1>
      {product.imageUrl && /^(https:\/\/|\/(?!\/))/.test(product.imageUrl) && (
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          className="mt-6 max-h-96 w-full rounded-xl object-contain"
        />
      )}
      <p className="mt-5 leading-7">{product.description}</p>
      <p className="mt-5 text-2xl font-semibold text-white">
        {formatPrice(product.priceCents, product.currency)}
      </p>
      <h2 className="mt-7 text-lg font-semibold text-white">Purpose</h2>
      <p className="mt-2 leading-7">{product.purpose}</p>
      <h2 className="mt-7 text-lg font-semibold text-white">Problem addressed</h2>
      <p className="mt-2 leading-7">{product.problemAddressed}</p>
      {groups.map(([title, values]) => {
        const items = values.filter((value): value is string => typeof value === 'string');
        return items.length ? (
          <section key={title}>
            <h2 className="mt-7 text-lg font-semibold text-white">{title}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              {items.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </section>
        ) : null;
      })}
      <section className="mt-8 rounded-xl border border-white/15 p-5 text-sm">
        <h2 className="text-lg font-semibold text-white">Publication evidence</h2>
        <dl className="mt-3 space-y-3 break-all">
          <div><dt className="text-cyan-300">Published</dt><dd>{product.publishedAt}</dd></div>
          <div><dt className="text-cyan-300">Artifact SHA-256</dt><dd className="font-mono">{product.artifactSha256}</dd></div>
          <div><dt className="text-cyan-300">Evidence SHA-256</dt><dd className="font-mono">{product.evidenceBundleSha256}</dd></div>
        </dl>
        <a
          className="mt-4 inline-block text-cyan-300 underline"
          href={'https://uarefake.space/workspace?job=' + encodeURIComponent(product.solutionJobId)}
        >
          Open verification in the SOLVEX terminal
        </a>
      </section>
      <p className="mt-6 text-sm leading-6">
        Viewing this page does not authorize execution or complete a purchase.
      </p>
      <a className="mt-3 inline-block text-cyan-300 underline" href={publicProductPath(product.slug)}>
        Permanent product link
      </a>
    </article>
  );
}

export function PublicDirectPage({ route }: { route: PublicRoute }) {
  useEffect(() => {
    if (route.kind === 'legal') {
      document.title = TITLES[route.document] + ' — SOLVEX';
    } else if (route.kind === 'product') {
      document.title = 'Marketplace product — SOLVEX';
    } else if (route.kind === 'store') {
      window.location.replace('/#marketplace');
    }
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) {
      canonical.href = 'https://uarefake.com' + (
        route.kind === 'legal'
          ? '/' + route.document
          : route.kind === 'product' && route.slug
            ? '/marketplace/products/' + encodeURIComponent(route.slug)
            : window.location.pathname
      );
    }
  }, [route]);

  return (
    <div className="min-h-screen bg-[#050608] px-4 py-10 text-slate-300">
      <div className="mx-auto max-w-3xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <a href="/" className="font-semibold tracking-wider text-cyan-300">SOLVEX</a>
          <nav aria-label="Site" className="flex flex-wrap gap-4 text-sm">
            <a className="underline" href="/#marketplace">Marketplace</a>
            <a className="underline" href="https://uarefake.space/">Customer terminal</a>
          </nav>
        </header>
        <main className="rounded-xl border border-white/15 bg-[#0A0E15] p-6">
          {route.kind === 'legal' ? (
            <>
              <h1 className="text-3xl font-semibold text-white">{TITLES[route.document]}</h1>
              <div className="mt-4"><LegalDocument documentType={route.document} /></div>
            </>
          ) : route.kind === 'product' ? (
            <ProductPage slug={route.slug} />
          ) : (
            <p><a className="text-cyan-300 underline" href="/#marketplace">Open the SOLVEX marketplace</a></p>
          )}
        </main>
        <nav aria-label="Legal" className="mt-6 flex flex-wrap gap-4 text-sm">
          {(Object.keys(TITLES) as LegalDocumentId[]).map((id) => (
            <a key={id} className="text-cyan-300 underline" href={'/' + id + '.html'}>{TITLES[id]}</a>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function currentPublicRoute(): PublicRoute | null {
  return resolvePublicRoute(window.location.pathname, window.location.search);
}
