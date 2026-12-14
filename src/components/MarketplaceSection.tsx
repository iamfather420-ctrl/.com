import { useMemo, useState } from 'react';
import { ShoppingBag, ArrowUpRight } from 'lucide-react';
import {
  CATALOG_PRODUCTS,
  MARKETPLACE_CATEGORIES,
  MarketplaceProduct,
  ProductCategory,
  formatPrice,
  isProductPurchasable,
} from '../data/catalog';

interface MarketplaceSectionProps {
  cartCount: number;
  onOpenCart: () => void;
  onSelectProduct: (product: MarketplaceProduct) => void;
  onAddToCart: (product: MarketplaceProduct) => void;
}

export function MarketplaceSection({
  cartCount,
  onOpenCart,
  onSelectProduct,
  onAddToCart,
}: MarketplaceSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    'All Offerings' | ProductCategory
  >('All Offerings');

  const visibleProducts = useMemo(() => {
    const approvedProducts = CATALOG_PRODUCTS.filter(
      (product) => product.approvedForCommercialRelease
    );
    if (selectedCategory === 'All Offerings') {
      return approvedProducts;
    }
    return approvedProducts.filter((product) => product.category === selectedCategory);
  }, [selectedCategory]);

  const isCatalogEmpty = CATALOG_PRODUCTS.filter(
    (product) => product.approvedForCommercialRelease
  ).length === 0;

  return (
    <section
      id="marketplace"
      aria-labelledby="marketplace-heading"
      className="relative border-t border-white/10 bg-[#06080C]/45 py-24 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Marketplace Header + Cart Action */}
        <div className="flex flex-col gap-6 rounded-xl border border-white/10 bg-[#06090F]/82 p-6 backdrop-blur-md sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-cyan-400">
              SOLVEX Commercial Marketplace
            </p>
            <h2
              id="marketplace-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl"
            >
              Commercially approved software, purpose-built tools, and services.
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-200">
              Only commercially approved SOLVEX offerings appear in this catalog. Every
              product listing follows structured verification and commercial release
              governance—proof before purchase.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex min-h-[44px] items-center justify-center gap-2.5 self-start rounded-md border border-white/15 bg-[#0D121B] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-cyan-400/50 hover:bg-[#121926] lg:self-auto"
          >
            <ShoppingBag className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span>Cart</span>
            <span className="font-mono text-xs text-slate-300 tabular-nums">
              ({cartCount})
            </span>
          </button>
        </div>

        {/* Interactive Category Filter Controls */}
        <div
          role="tablist"
          aria-label="Marketplace product categories"
          className="mt-10 flex flex-wrap items-center gap-2 border-b border-white/10 pb-6"
        >
          {MARKETPLACE_CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[40px] rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'border border-white/10 bg-[#0B0F17] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Catalog Body: Honest Empty State OR Structured Product Grid */}
        {isCatalogEmpty ? (
          <div
            data-daisy-target="marketplace-catalog"
            className="mt-10 rounded-xl border border-white/12 bg-[#0A0E15] p-8 sm:p-12"
          >
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="font-mono text-xs font-semibold tracking-wider text-cyan-400">
                  NO PRODUCTS RELEASED
                </p>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  CATALOG PREPARING FOR RELEASE
                </h3>
                <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
                  SOLVEX is preparing its marketplace of approved purpose-built software
                  and products. New offerings will appear as they become commercially
                  available.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#contact"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-blue-500"
                  >
                    Submit Commercial Inquiry
                  </a>
                  <a
                    href="https://uarefake.space/guest-preview?source=uarefake.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-cyan-400/40 bg-cyan-950/50 px-5 py-2.5 text-sm font-semibold text-cyan-200 whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-cyan-300 hover:bg-cyan-900/60"
                  >
                    Enter Guest Preview
                  </a>
                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-200 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-white/10"
                  >
                    Inspect Cart & Checkout Status
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#06090F] p-6 lg:col-span-5">
                <h4 className="text-sm font-semibold text-white">
                  Planned Commercial Categories
                </h4>
                <p className="mt-2 text-xs leading-5 text-slate-400">
                  The marketplace architecture is structured for immediate release across
                  four offering classes once approved:
                </p>
                <ul className="mt-5 space-y-3 border-t border-white/10 pt-4 text-sm text-slate-300">
                  <li className="flex items-center justify-between gap-3">
                    <span>Approved JIT software</span>
                    <span className="font-mono text-xs text-slate-500">Pending release</span>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>Purpose-built business software</span>
                    <span className="font-mono text-xs text-slate-500">Pending release</span>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>SOLVEX products</span>
                    <span className="font-mono text-xs text-slate-500">Pending release</span>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>SOLVEX services</span>
                    <span className="font-mono text-xs text-slate-500">Pending release</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="mt-10 rounded-xl border border-white/10 bg-[#0A0E15] p-10 text-center">
            <p className="text-base font-semibold text-white">
              No released offerings in {selectedCategory}
            </p>
            <p className="mt-2 text-sm text-slate-400">
              Select another category or view all released offerings.
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory('All Offerings')}
              className="mt-5 inline-flex min-h-[40px] items-center justify-center rounded-md border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
            >
              Show All Offerings
            </button>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((product) => {
              const purchasable = isProductPurchasable(product);
              return (
                <article
                  key={product.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#0B1018] transition-colors duration-150 hover:border-cyan-500/40"
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/10 bg-[#06090F]">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.16),transparent_70%)] px-6 text-center">
                          <span className="font-display text-sm font-semibold tracking-wider text-slate-300">
                            {product.name}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={purchasable ? 'text-cyan-400' : 'text-slate-500'}>
                          {purchasable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-lg font-semibold text-white">
                        {product.name}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-300">
                        {product.shortDescription}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-white/10 px-6 py-4">
                    <span className="font-mono text-base font-semibold text-white tabular-nums">
                      {purchasable
                        ? formatPrice(product.priceCents, product.currency)
                        : 'Not Released'}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-md border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 transition-colors hover:bg-white/10"
                      >
                        <span>Details</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={!purchasable}
                        onClick={() => onAddToCart(product)}
                        className="inline-flex min-h-[40px] items-center justify-center rounded-md bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
