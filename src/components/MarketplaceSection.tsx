import { useMemo, useState } from 'react';
import { ShoppingBag, ArrowUpRight } from 'lucide-react';
import {
  MARKETPLACE_CATEGORIES,
  MarketplaceProduct,
  formatPrice,
  isProductPurchasable,
} from '../data/catalog';

interface MarketplaceSectionProps {
  products: readonly MarketplaceProduct[];
  catalogStatus?: 'loading' | 'ready' | 'unavailable';
  persistencePending?: boolean;
  cartCount: number;
  onOpenCart: () => void;
  onSelectProduct: (product: MarketplaceProduct) => void;
  onAddToCart: (product: MarketplaceProduct) => void;
}



export function MarketplaceSection({ products, catalogStatus = 'ready', persistencePending = false, cartCount, onOpenCart, onSelectProduct, onAddToCart }: MarketplaceSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All Offerings');
  const categoryTabs = useMemo(() => {
    const extras = products
      .map((product) => product.category)
      .filter((category) => !MARKETPLACE_CATEGORIES.includes(category));
    return [...MARKETPLACE_CATEGORIES, ...Array.from(new Set(extras))];
  }, [products]);
  const visibleProducts = useMemo(() => {
    const approved = products.filter((product) => product.approvedForCommercialRelease);
    return selectedCategory === 'All Offerings' ? approved : approved.filter((product) => product.category === selectedCategory);
  }, [products, selectedCategory]);
  const hasReleasedProducts = products.some((product) => product.approvedForCommercialRelease);

  return (
    <section id="marketplace" aria-labelledby="marketplace-heading" className="relative border-t border-white/10 bg-[#06080C]/45 py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 rounded-xl border border-white/10 bg-[#06090F]/82 p-6 backdrop-blur-md sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-cyan-400">SOLVEX · JIT SOLUTION MARKETPLACE</p>
            <h2 id="marketplace-heading" className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Solutions built around real problems.
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-200">
              Only solutions that complete terminal testing, independent verification, and formal approval appear here. Candidate solutions and unverified software are never offered for purchase.
            </p>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              Nonprofit organizations can{' '}
              <a href="#nonprofits" className="font-medium text-cyan-300 underline-offset-2 hover:underline">
                apply for SOLVEX for Nonprofits
              </a>
              . Free use is granted only after review.
            </p>
          </div>
          {persistencePending && (
            <p role="status" className="mt-4 text-sm leading-6 text-amber-200">
              Persistent marketplace storage is not ready. Publication is unavailable until that storage is ready.
            </p>
          )}
          {hasReleasedProducts && (
          <button type="button" onClick={onOpenCart} className="inline-flex min-h-[44px] items-center justify-center gap-2.5 self-start rounded-md border border-white/15 bg-[#0D121B] px-5 py-2.5 text-sm font-semibold text-white hover:border-cyan-400/50 hover:bg-[#121926] lg:self-auto">
            <ShoppingBag className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span>Cart ({cartCount})</span>
          </button>
          )}
        </div>

        {hasReleasedProducts && (
        <div role="tablist" aria-label="Marketplace product categories" className="mt-10 flex flex-wrap items-center gap-2 border-b border-white/10 pb-6">
          {categoryTabs.map((category) => {
            const active = selectedCategory === category;
            return <button key={category} type="button" role="tab" aria-selected={active} onClick={() => setSelectedCategory(category)} className={`min-h-[40px] rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${active ? 'bg-blue-600 text-white' : 'border border-white/10 bg-[#0B0F17] text-slate-300 hover:border-white/25 hover:text-white'}`}>{category}</button>;
          })}
        </div>
        )}

        {visibleProducts.length > 0 ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((product) => {
              const purchasable = isProductPurchasable(product);
              return <article key={product.id} className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#0B1018] hover:border-cyan-500/40">
                <div>
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/10 bg-[#06090F]">
                    {product.imageUrl ? <img src={product.imageUrl} alt={product.name} referrerPolicy="no-referrer" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.16),transparent_70%)] px-6 text-center"><span className="font-display text-sm font-semibold tracking-wider text-slate-300">{product.name}</span></div>}
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-2 text-xs text-slate-400"><span>{product.category}</span><span>·</span><span className={purchasable ? 'text-cyan-400' : 'text-slate-500'}>{purchasable ? 'Available' : 'Not released'}</span></div>
                    <h3 className="mt-2.5 text-lg font-semibold text-white">{product.name}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{product.shortDescription}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-white/10 px-6 py-4">
                  <span className="font-mono text-base font-semibold text-white">{purchasable ? formatPrice(product.priceCents, product.currency) : 'Not released'}</span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => onSelectProduct(product)} className="inline-flex min-h-[40px] items-center gap-1 rounded-md border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10">Details <ArrowUpRight className="h-3.5 w-3.5" /></button>
                    <button type="button" disabled={!purchasable} onClick={() => onAddToCart(product)} className="inline-flex min-h-[40px] items-center justify-center rounded-md bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500">Add to Cart</button>
                  </div>
                </div>
              </article>;
            })}
          </div>
        ) : (
          <div data-daisy-target="marketplace-catalog" className="mt-10 rounded-xl border border-white/10 bg-[#0B1018] p-8 sm:p-10">
            <p className="font-mono text-xs font-semibold tracking-[0.16em] text-cyan-400">MARKETPLACE STATUS</p>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {catalogStatus === 'loading'
                ? 'Loading the published catalog.'
                : catalogStatus === 'unavailable'
                  ? 'The published catalog could not be loaded.'
                  : hasReleasedProducts
                    ? 'No approved products in this category.'
                    : 'No verified products are currently listed.'}
            </h3>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
              {catalogStatus === 'loading'
                ? 'The marketplace reads only the authoritative published catalog. No placeholder products are shown while that request is in progress.'
                : catalogStatus === 'unavailable'
                  ? 'No products are displayed because the authoritative catalog response was unavailable or failed its publication contract. Nothing is invented to fill the catalog.'
                  : hasReleasedProducts
                    ? 'Select All Offerings to view the currently approved SOLVEX products.'
                    : 'Products appear here only after they are published, product-correctness verified, and priced in the authoritative catalog. Unreleased candidates and unverified software remain unavailable for purchase.'}
            </p>
            {hasReleasedProducts && (
              <button
                type="button"
                onClick={() => setSelectedCategory('All Offerings')}
                className="mt-6 inline-flex min-h-[40px] items-center justify-center rounded-md border border-cyan-400/40 px-4 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-950/50"
              >
                View all approved offerings
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
