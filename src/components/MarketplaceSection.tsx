import { useMemo, useState } from 'react';
import { ShoppingBag, ArrowUpRight, ArrowRight, Boxes, Workflow, ReceiptText, Network, Building2 } from 'lucide-react';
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

const SOLUTION_PATHS = [
  { title: 'Finance & Invoice Operations', description: 'Reconciliation, exception handling, payment workflows, and late-invoice resolution.', icon: ReceiptText },
  { title: 'Distribution & Fulfillment', description: 'Order flow, allocation, delivery coordination, and operational bottlenecks.', icon: Boxes },
  { title: 'Business Process Automation', description: 'Purpose-built workflows shaped around the way your organization actually operates.', icon: Workflow },
  { title: 'Systems & Data Integration', description: 'Cross-system coordination, data movement, validation, and process continuity.', icon: Network },
];

export function MarketplaceSection({ cartCount, onOpenCart, onSelectProduct, onAddToCart }: MarketplaceSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All Offerings' | ProductCategory>('All Offerings');
  const visibleProducts = useMemo(() => {
    const approved = CATALOG_PRODUCTS.filter((product) => product.approvedForCommercialRelease);
    return selectedCategory === 'All Offerings' ? approved : approved.filter((product) => product.category === selectedCategory);
  }, [selectedCategory]);
  const hasReleasedProducts = CATALOG_PRODUCTS.some((product) => product.approvedForCommercialRelease);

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
              Explore solution areas or test an available JIT offering. Submit your own business problem and SOLVEX can develop a purpose-built solution for verification and potential marketplace publication.
            </p>
          </div>
          <button type="button" onClick={onOpenCart} className="inline-flex min-h-[44px] items-center justify-center gap-2.5 self-start rounded-md border border-white/15 bg-[#0D121B] px-5 py-2.5 text-sm font-semibold text-white hover:border-cyan-400/50 hover:bg-[#121926] lg:self-auto">
            <ShoppingBag className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span>Cart ({cartCount})</span>
          </button>
        </div>

        <div role="tablist" aria-label="Marketplace product categories" className="mt-10 flex flex-wrap items-center gap-2 border-b border-white/10 pb-6">
          {MARKETPLACE_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return <button key={category} type="button" role="tab" aria-selected={active} onClick={() => setSelectedCategory(category)} className={`min-h-[40px] rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${active ? 'bg-blue-600 text-white' : 'border border-white/10 bg-[#0B0F17] text-slate-300 hover:border-white/25 hover:text-white'}`}>{category}</button>;
          })}
        </div>

        {visibleProducts.length > 0 ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((product) => {
              const purchasable = isProductPurchasable(product);
              return <article key={product.id} className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#0B1018] hover:border-cyan-500/40">
                <div>
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/10 bg-[#06090F]">
                    {product.imageUrl ? <img src={product.imageUrl} alt={product.name} referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.16),transparent_70%)] px-6 text-center"><span className="font-display text-sm font-semibold tracking-wider text-slate-300">{product.name}</span></div>}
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
          <div data-daisy-target="marketplace-catalog" className="mt-10">
            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-xs font-semibold tracking-wider text-cyan-400">SOLUTION DISCOVERY</p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Start with the problem. Build the solution.</h3>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">These are starting points for customer problem submissions—not prebuilt or verified products. Submit the actual problem to generate and test its JIT solution.</p>
              </div>
              <a href="https://uarefake.space/guest-preview?source=uarefake.com" className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-md bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500">Enter SOLVEX <ArrowRight className="h-4 w-4" /></a>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {SOLUTION_PATHS.map(({ title, description, icon: Icon }) => <a key={title} href="https://uarefake.space/guest-preview?source=uarefake.com" className="group flex min-h-64 flex-col rounded-xl border border-white/10 bg-[#0B1018] p-6 transition-colors hover:border-cyan-400/50 hover:bg-[#0D1520]">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-950/40 text-cyan-300"><Icon className="h-6 w-6" /></div>
                <h4 className="mt-6 text-lg font-semibold text-white">{title}</h4>
                <p className="mt-3 flex-1 text-sm leading-6 text-slate-400">{description}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 group-hover:text-cyan-200">Submit a problem <ArrowRight className="h-4 w-4" /></span>
              </a>)}
            </div>
            <div className="mt-7 flex flex-col gap-3 rounded-xl border border-white/10 bg-[#090D14] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="text-sm font-semibold text-white">Have a problem that doesn't fit a category?</p><p className="mt-1 text-sm text-slate-400">Describe it directly. SOLVEX starts with your problem, not a predefined product.</p></div>
              <a href="https://uarefake.space/guest-preview?source=uarefake.com" className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-md border border-cyan-400/40 px-4 py-2 text-sm font-semibold text-cyan-200 hover:bg-cyan-950/50">Enter as Guest</a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
