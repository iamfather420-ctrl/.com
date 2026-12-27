import { useEffect } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import {
  CartItem,
  calculateCartSubtotalCents,
  formatPrice,
  isProductPurchasable,
} from '../data/catalog';

interface CartDrawerProps {
  isOpen: boolean;
  items: readonly CartItem[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, nextQuantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const subtotalCents = calculateCartSubtotalCents(items);
  const hasUnavailableItem = items.some((item) => !isProductPurchasable(item.product));

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#080B10] text-slate-100"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h3 id="cart-drawer-title" className="text-lg font-semibold text-white">
              Marketplace Cart
            </h3>
            <p className="text-xs text-slate-400">
              {items.length} {items.length === 1 ? 'item' : 'items'} · checkout unavailable
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {items.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#0C1018] p-6">
              <p className="text-sm font-semibold text-white">Your cart is empty.</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                No commercially released SOLVEX products are currently selected.
                Approved offerings can appear here when they are published in the
                authoritative catalog.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => {
                const purchasable = isProductPurchasable(item.product);
                return (
                  <li
                    key={item.product.id}
                    className="rounded-lg border border-white/10 bg-[#0D121B] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {item.product.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {item.product.category}
                        </p>
                        {!purchasable && (
                          <p className="mt-1.5 text-xs font-medium text-amber-400">
                            Currently unavailable for purchase
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.product.id)}
                        aria-label={`Remove ${item.product.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-slate-400 transition-colors hover:border-white/25 hover:text-white"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-3">
                      <div className="inline-flex items-center rounded-md border border-white/15 bg-[#06090E]">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                          aria-label={`Decrease quantity for ${item.product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center text-slate-300 hover:text-white"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center font-mono text-xs text-white tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                          aria-label={`Increase quantity for ${item.product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center text-slate-300 hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold text-white tabular-nums">
                        {formatPrice(item.product.priceCents * item.quantity, item.product.currency)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-6 rounded-lg border border-amber-500/25 bg-amber-950/15 p-5">
            <h4 className="text-xs font-semibold text-amber-300">Secure checkout is not enabled</h4>
            <p className="mt-2 text-xs leading-5 text-slate-300">
              No payment can be taken from this cart. Checkout will remain disabled until
              SOLVEX creates orders server-side, verifies provider capture and webhook
              signatures, enforces idempotency, reconciles the final amount, and records
              the resulting purchase entitlement. A browser-side payment confirmation
              is not proof of a completed SOLVEX purchase.
            </p>
          </div>
        </div>

        <div className="border-t border-white/10 bg-[#06090E] px-6 py-5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm text-slate-300">Estimated Subtotal</span>
            <span className="font-mono text-xl font-semibold text-white tabular-nums">
              {formatPrice(subtotalCents, 'USD')}
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-2.5">
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex min-h-[44px] w-full cursor-not-allowed items-center justify-center rounded-md bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-500"
            >
              Checkout unavailable
            </button>
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-md border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
              >
                Clear Cart
              </button>
            )}
            {hasUnavailableItem && (
              <p className="text-center text-xs text-amber-300">
                One or more cart items are not currently purchasable.
              </p>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
