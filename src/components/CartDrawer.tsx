import { useEffect, useRef, useState } from 'react';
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

interface PayPalButtonsInstance {
  render: (container: HTMLElement) => Promise<void>;
  close?: () => Promise<void> | void;
}

interface PayPalNamespace {
  Buttons: (options: {
    style?: {
      layout?: 'vertical' | 'horizontal';
      color?: 'blue' | 'black' | 'silver' | 'white' | 'gold';
      shape?: 'rect' | 'pill';
      label?: 'paypal' | 'checkout' | 'pay';
    };
    createOrder: (
      data: unknown,
      actions: {
        order: {
          create: (payload: {
            purchase_units: Array<{
              description: string;
              amount: {
                currency_code: string;
                value: string;
              };
            }>;
          }) => Promise<string>;
        };
      }
    ) => Promise<string>;
    onApprove: (
      data: { orderID?: string },
      actions: {
        order: {
          capture: () => Promise<{ id?: string; status?: string }>;
        };
      }
    ) => Promise<void>;
    onError?: (err: unknown) => void;
  }) => PayPalButtonsInstance;
}

declare global {
  interface Window {
    paypal?: PayPalNamespace;
  }
}

const PAYPAL_CLIENT_ID = (
  import.meta.env.VITE_PAYPAL_CLIENT_ID as string | undefined
)?.trim();
const PAYPAL_CURRENCY =
  (import.meta.env.VITE_PAYPAL_CURRENCY as string | undefined)?.trim() || 'USD';

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [checkoutNoticeVisible, setCheckoutNoticeVisible] = useState(false);
  const [paypalState, setPaypalState] = useState<
    'idle' | 'loading' | 'ready' | 'error' | 'completed'
  >('idle');
  const [paypalError, setPaypalError] = useState<string | null>(null);
  const [capturedOrderId, setCapturedOrderId] = useState<string | null>(null);
  const paypalContainerRef = useRef<HTMLDivElement | null>(null);

  const subtotalCents = calculateCartSubtotalCents(items);
  const hasUnavailableItem = items.some((item) => !isProductPurchasable(item.product));
  const hasPayPalClientId = Boolean(PAYPAL_CLIENT_ID && PAYPAL_CLIENT_ID.length > 8);
  const canRenderPayPal =
    isOpen &&
    hasPayPalClientId &&
    items.length > 0 &&
    !hasUnavailableItem &&
    subtotalCents > 0;

  useEffect(() => {
    if (!isOpen) {
      setCheckoutNoticeVisible(false);
      setPaypalError(null);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!canRenderPayPal || !PAYPAL_CLIENT_ID) {
      setPaypalState('idle');
      return;
    }

    let cancelled = false;
    let buttonsInstance: PayPalButtonsInstance | null = null;

    const mountButtons = async () => {
      const container = paypalContainerRef.current;
      if (!container || !window.paypal || cancelled) return;

      container.innerHTML = '';
      setPaypalError(null);

      try {
        buttonsInstance = window.paypal.Buttons({
          style: {
            layout: 'vertical',
            color: 'blue',
            shape: 'rect',
            label: 'paypal',
          },
          createOrder: (_data, actions) => {
            return actions.order.create({
              purchase_units: [
                {
                  description: `SOLVEX Marketplace Order (${items.length} item${items.length === 1 ? '' : 's'})`,
                  amount: {
                    currency_code: PAYPAL_CURRENCY,
                    value: (subtotalCents / 100).toFixed(2),
                  },
                },
              ],
            });
          },
          onApprove: async (_data, actions) => {
            const details = await actions.order.capture();
            if (!cancelled && details?.status === 'COMPLETED' && details?.id) {
              setCapturedOrderId(details.id);
              setPaypalState('completed');
              onClearCart();
            }
          },
          onError: () => {
            if (!cancelled) {
              setPaypalError(
                'PayPal could not initialize or complete this checkout session. No charge was confirmed.'
              );
              setPaypalState('error');
            }
          },
        });

        await buttonsInstance.render(container);
        if (!cancelled) {
          setPaypalState('ready');
        }
      } catch {
        if (!cancelled) {
          setPaypalError(
            'Unable to render PayPal Checkout buttons. Verify your PayPal Client ID configuration.'
          );
          setPaypalState('error');
        }
      }
    };

    if (window.paypal) {
      mountButtons();
    } else {
      setPaypalState('loading');
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[data-solvex-paypal-sdk="true"]'
      );

      if (existingScript) {
        existingScript.addEventListener('load', mountButtons, { once: true });
      } else {
        const script = document.createElement('script');
        script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(PAYPAL_CLIENT_ID)}&currency=${encodeURIComponent(PAYPAL_CURRENCY)}&intent=capture`;
        script.async = true;
        script.dataset.solvexPaypalSdk = 'true';
        script.onload = () => {
          void mountButtons();
        };
        script.onerror = () => {
          if (!cancelled) {
            setPaypalError(
              'Failed to load the PayPal JavaScript SDK. Check network connectivity and your PayPal Client ID.'
            );
            setPaypalState('error');
          }
        };
        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (buttonsInstance && typeof buttonsInstance.close === 'function') {
        void buttonsInstance.close();
      }
    };
  }, [canRenderPayPal, items, onClearCart, subtotalCents]);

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
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h3
              id="cart-drawer-title"
              className="text-lg font-semibold text-white"
            >
              Marketplace Cart
            </h3>
            <p className="text-xs text-slate-400">
              {items.length} {items.length === 1 ? 'item' : 'items'} · PayPal Checkout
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

        {/* Cart Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {paypalState === 'completed' && capturedOrderId && (
            <div
              role="status"
              className="mb-5 rounded-lg border border-cyan-500/40 bg-cyan-950/30 p-4 text-xs leading-5 text-slate-200"
            >
              <p className="font-semibold text-white">PayPal payment confirmed.</p>
              <p className="mt-1 font-mono text-cyan-300">
                PayPal Order ID: {capturedOrderId}
              </p>
            </div>
          )}

          {items.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-[#0C1018] p-6">
              <p className="text-sm font-semibold text-white">Your cart is empty.</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                No commercially released SOLVEX products are currently selected. Once
                approved offerings are published in the catalog, available products can
                be added and checked out via PayPal here.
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
                          onClick={() =>
                            onUpdateQuantity(item.product.id, item.quantity - 1)
                          }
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
                          onClick={() =>
                            onUpdateQuantity(item.product.id, item.quantity + 1)
                          }
                          aria-label={`Increase quantity for ${item.product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center text-slate-300 hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="font-mono text-sm font-semibold text-white tabular-nums">
                        {formatPrice(
                          item.product.priceCents * item.quantity,
                          item.product.currency
                        )}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* PayPal Checkout Integration Status */}
          <div className="mt-6 rounded-lg border border-white/10 bg-[#0A0E15] p-5">
            <h4 className="text-xs font-semibold text-cyan-400">
              PayPal Checkout Integration
            </h4>
            {hasPayPalClientId ? (
              <p className="mt-2 text-xs leading-5 text-slate-300">
                PayPal Client ID is configured. Once commercially approved SOLVEX
                products are released and added to your cart, live PayPal Checkout
                buttons render below. No payment is marked successful until PayPal
                confirms capture.
              </p>
            ) : (
              <p className="mt-2 text-xs leading-5 text-slate-300">
                SOLVEX Marketplace uses <strong className="text-white">PayPal</strong>{' '}
                for commercial checkout. Add your public{' '}
                <span className="font-mono text-cyan-300">VITE_PAYPAL_CLIENT_ID</span>{' '}
                environment variable to activate PayPal Checkout buttons when approved
                catalog products are released. Keep your PayPal Client Secret off the
                frontend.
              </p>
            )}

            {paypalError && (
              <p
                role="alert"
                className="mt-3 border-t border-white/10 pt-3 text-xs leading-5 text-rose-400"
              >
                {paypalError}
              </p>
            )}

            {checkoutNoticeVisible && !hasPayPalClientId && (
              <p
                role="status"
                className="mt-3 border-t border-white/10 pt-3 text-xs leading-5 text-amber-300"
              >
                PayPal Checkout is awaiting your{' '}
                <span className="font-mono">VITE_PAYPAL_CLIENT_ID</span> configuration.
                No payment has been processed.
              </p>
            )}
          </div>
        </div>

        {/* Footer Totals & PayPal Actions */}
        <div className="border-t border-white/10 bg-[#06090E] px-6 py-5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm text-slate-300">Estimated Subtotal</span>
            <span className="font-mono text-xl font-semibold text-white tabular-nums">
              {formatPrice(subtotalCents, 'USD')}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            {canRenderPayPal ? (
              <div>
                {paypalState === 'loading' && (
                  <p className="mb-2 text-center text-xs text-slate-400">
                    Loading PayPal Checkout…
                  </p>
                )}
                <div ref={paypalContainerRef} />
              </div>
            ) : (
              <button
                type="button"
                disabled={items.length === 0 || hasUnavailableItem}
                onClick={() => setCheckoutNoticeVisible(true)}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
              >
                Checkout with PayPal
              </button>
            )}

            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-md border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
              >
                Clear Cart
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
