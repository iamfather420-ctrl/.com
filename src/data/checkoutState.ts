export type PaymentsState = 'disabled' | 'enabled' | 'unknown';

export interface CheckoutReadiness {
  payments: PaymentsState;
  catalogReady: boolean;
  label: string;
  detail: string;
  canStartCheckout: boolean;
}

function readPaymentsFlag(payload: unknown): PaymentsState {
  if (!payload || typeof payload !== 'object') return 'unknown';
  const record = payload as { paymentsEnabled?: unknown; payments_enabled?: unknown };
  const flag = record.paymentsEnabled ?? record.payments_enabled;
  if (flag === true) return 'enabled';
  if (flag === false) return 'disabled';
  return 'unknown';
}

export function paymentsStateFromCatalog(payload: unknown): PaymentsState {
  return readPaymentsFlag(payload);
}

export function paymentsStateFromHealth(payload: unknown): PaymentsState {
  return readPaymentsFlag(payload);
}

/**
 * Checkout stays closed unless the backend explicitly enables payments.
 * This site has no payment provider, so an enabled flag still cannot charge a card.
 */
export function describeCheckoutReadiness(input: {
  payments: PaymentsState;
  catalogReady: boolean;
  purchasableItemCount: number;
}): CheckoutReadiness {
  if (input.payments !== 'enabled') {
    return {
      payments: input.payments,
      catalogReady: input.catalogReady,
      label: 'Purchasing opens soon',
      detail:
        'The SOLVEX backend has not enabled payments. This cart cannot take payment, and no payment provider is connected.',
      canStartCheckout: false,
    };
  }

  if (!input.catalogReady || input.purchasableItemCount < 1) {
    return {
      payments: 'enabled',
      catalogReady: input.catalogReady,
      label: 'Purchasing opens soon',
      detail:
        'Payments are enabled, but the cart has no currently purchasable catalog item.',
      canStartCheckout: false,
    };
  }

  return {
    payments: 'enabled',
    catalogReady: true,
    label: 'Checkout unavailable',
    detail:
      'The backend reports that payments are enabled, but this site has no owner-approved payment provider. No charge can be started from the browser.',
    canStartCheckout: false,
  };
}
