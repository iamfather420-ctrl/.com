import assert from 'node:assert/strict';
import {
  describeCheckoutReadiness,
  paymentsStateFromCatalog,
  paymentsStateFromHealth,
} from '../checkoutState';

assert.equal(paymentsStateFromCatalog({ state: 'AUTHORITATIVE_PUBLISHED_CATALOG' }), 'unknown');
assert.equal(paymentsStateFromCatalog({ paymentsEnabled: false }), 'disabled');
assert.equal(paymentsStateFromHealth({ paymentsEnabled: false }), 'disabled');
assert.equal(paymentsStateFromHealth({ paymentsEnabled: true }), 'enabled');

const closed = describeCheckoutReadiness({
  payments: 'disabled',
  catalogReady: true,
  purchasableItemCount: 1,
});
assert.equal(closed.label, 'Purchasing opens soon');
assert.equal(closed.canStartCheckout, false);

const unknown = describeCheckoutReadiness({
  payments: 'unknown',
  catalogReady: false,
  purchasableItemCount: 0,
});
assert.equal(unknown.label, 'Purchasing opens soon');
assert.equal(unknown.canStartCheckout, false);

const enabledWithoutProvider = describeCheckoutReadiness({
  payments: 'enabled',
  catalogReady: true,
  purchasableItemCount: 1,
});
assert.equal(enabledWithoutProvider.canStartCheckout, false);
assert.match(enabledWithoutProvider.detail, /no owner-approved payment provider/);

console.log('CHECKOUT STATE TESTS PASSED');
