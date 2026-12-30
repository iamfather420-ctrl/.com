export type ProductCategory = string;

export type ProductAvailability = 'available' | 'upcoming' | 'unavailable';

export interface MarketplaceProduct {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  shortDescription: string;
  description: string;
  imageUrl?: string;
  purpose: string;
  problemAddressed: string;
  capabilities: string[];
  features: string[];
  compatibility: string[];
  priceCents: number;
  currency: 'USD';
  availability: ProductAvailability;
  approvedForCommercialRelease: boolean;
}

export interface CartItem {
  product: MarketplaceProduct;
  quantity: number;
}

export const KNOWN_MARKETPLACE_CATEGORIES = [
  'Approved JIT Software',
  'Purpose-Built Business Software',
  'SOLVEX Products',
  'SOLVEX Services',
] as const;

export const MARKETPLACE_CATEGORIES: readonly string[] = [
  'All Offerings',
  ...KNOWN_MARKETPLACE_CATEGORIES,
];

/**
 * Commercially approved SOLVEX catalog.
 *
 * Intentionally empty until approved SOLVEX products and services are formally
 * cleared for commercial release. Live listings come only from the Full-Build
 * published catalog endpoint.
 */
export const CATALOG_PRODUCTS: readonly MarketplaceProduct[] = [];

export function isProductPurchasable(product: MarketplaceProduct): boolean {
  return (
    product.approvedForCommercialRelease === true &&
    product.availability === 'available' &&
    Number.isInteger(product.priceCents) &&
    product.priceCents > 0
  );
}

export function formatPrice(priceCents: number, currency: 'USD' = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(priceCents / 100);
}

export function calculateCartSubtotalCents(items: readonly CartItem[]): number {
  return items.reduce((total, item) => {
    if (!isProductPurchasable(item.product)) {
      return total;
    }
    const safeQuantity = Math.max(0, Math.min(99, Math.floor(item.quantity)));
    return total + item.product.priceCents * safeQuantity;
  }, 0);
}
