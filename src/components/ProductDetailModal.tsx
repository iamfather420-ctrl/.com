import { useEffect } from 'react';
import { publicProductPath } from '../data/publicRoutes';
import { X } from 'lucide-react';
import {
  MarketplaceProduct,
  formatPrice,
  isProductPurchasable,
} from '../data/catalog';

interface ProductDetailModalProps {
  product: MarketplaceProduct | null;
  onClose: () => void;
  onAddToCart: (product: MarketplaceProduct) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const purchasable = isProductPurchasable(product);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-white/15 bg-[#0A0E15] text-slate-100"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/10 bg-[#0A0E15]/95 px-6 py-4 backdrop-blur">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span className={purchasable ? 'text-cyan-400' : 'text-slate-500'}>
                {purchasable ? 'Commercially available' : 'Unavailable for purchase'}
              </span>
            </div>
            <h3
              id="product-detail-title"
              className="mt-1 truncate text-xl font-semibold text-white"
            >
              {product.name}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Product Imagery & Core Information */}
        <div className="p-6 sm:p-8">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-lg border border-white/10 bg-[#05070B]">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.18),transparent_70%)] px-6 text-center">
                <span className="font-display text-lg font-semibold tracking-wide text-slate-200">
                  {product.name}
                </span>
              </div>
            )}
          </div>

          <p className="mt-6 text-base leading-7 text-slate-200">
            {product.description}
          </p>

          {/* Purpose & Problem Addressed */}
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="rounded-lg border border-white/10 bg-[#0D121B] p-5">
              <h4 className="text-xs font-semibold text-cyan-400">Purpose</h4>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {product.purpose}
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#0D121B] p-5">
              <h4 className="text-xs font-semibold text-cyan-400">
                Problem Addressed
              </h4>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {product.problemAddressed}
              </p>
            </div>
          </div>

          {/* Capabilities, Features, Compatibility */}
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            <div>
              <h4 className="text-sm font-semibold text-white">Capabilities</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                {product.capabilities.map((cap) => (
                  <li key={cap} className="leading-5">
                    {cap}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">Features</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                {product.features.map((feat) => (
                  <li key={feat} className="leading-5">
                    {feat}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">Compatibility</h4>
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                {product.compatibility.map((compat) => (
                  <li key={compat} className="leading-5">
                    {compat}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {product.approvedForCommercialRelease && product.availability === 'available' && (
            <p className="mt-6 text-sm">
              <a className="text-cyan-300 underline" href={publicProductPath(product.slug)}>
                Direct link to this product
              </a>
            </p>
          )}

          {/* Pricing & Purchase Action */}
          <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-slate-400">Commercial Price</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white tabular-nums">
                {purchasable
                  ? formatPrice(product.priceCents, product.currency)
                  : 'Not yet released'}
              </p>
            </div>

            <button
              type="button"
              disabled={!purchasable}
              onClick={() => {
                onAddToCart(product);
                onClose();
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
            >
              {purchasable ? 'Add to Cart' : 'Unavailable for Purchase'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
