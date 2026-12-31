import assert from 'node:assert/strict';
import { findPublishedProduct, publicProductPath, resolvePublicRoute } from '../publicRoutes';

for (const document of ['privacy', 'terms', 'refund', 'license']) {
  for (const suffix of ['', '/', '.html', '/index.html']) {
    assert.deepEqual(resolvePublicRoute('/' + document + suffix), { kind: 'legal', document });
  }
}
assert.equal(resolvePublicRoute('/'), null);
assert.equal(resolvePublicRoute('/unknown'), null);
assert.deepEqual(resolvePublicRoute('/store'), { kind: 'store' });
assert.deepEqual(resolvePublicRoute('/marketplace/products/product-1'), { kind: 'product', slug: 'product-1' });
assert.deepEqual(resolvePublicRoute('/marketplace/products/%E0%A4%A'), { kind: 'product', slug: null });
assert.deepEqual(resolvePublicRoute('/marketplace/products/a%2Fb'), { kind: 'product', slug: null });
const link = new URL(publicProductPath('product-1'), 'https://uarefake.com');
assert.deepEqual(resolvePublicRoute(link.pathname, link.search), { kind: 'product', slug: 'product-1' });
assert.deepEqual(resolvePublicRoute('/', '?product=product-1'), { kind: 'product', slug: 'product-1' });
assert.deepEqual(resolvePublicRoute('/product.html', '?slug=a&slug=b'), { kind: 'product', slug: null });
const products = [{ slug: 'published' }];
assert.equal(findPublishedProduct(products, 'published'), products[0]);
assert.equal(findPublishedProduct(products, 'unpublished'), null);
assert.equal(findPublishedProduct([{ slug: 'same' }, { slug: 'same' }], 'same'), null);
console.log('public route tests passed');
