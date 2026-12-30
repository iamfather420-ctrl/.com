import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve('.');
const robots = readFileSync(path.join(root, 'public/robots.txt'), 'utf8');
const sitemap = readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
const headers = readFileSync(path.join(root, 'scripts/security-headers.mjs'), 'utf8');
const html = readFileSync(path.join(root, 'index.html'), 'utf8');

assert.match(robots, /Sitemap: https:\/\/www\.uarefake\.com\/sitemap\.xml/);
assert.match(sitemap, /<loc>https:\/\/www\.uarefake\.com\/<\/loc>/);
assert.match(headers, /Strict-Transport-Security/);
assert.match(headers, /solvex-kinetic-120-clone\.onrender\.com/);
assert.match(headers, /camera=\(self\), microphone=\(self\)/);
assert.match(headers, /frame-ancestors 'none'/);
assert.match(html, /application\/ld\+json/);

console.log('PUBLIC SITE ASSET CHECKS PASSED');
