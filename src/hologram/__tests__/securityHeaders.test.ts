import assert from 'node:assert/strict';
import test from 'node:test';
import { PUBLIC_SITE_HEADERS } from '../../../scripts/security-headers.mjs';

test('public site CSP permits only first-party Daisy ONNX WebAssembly execution', () => {
  const csp = PUBLIC_SITE_HEADERS['Content-Security-Policy'];
  assert.match(csp, /script-src[^;]*https:\/\/solvex-kinetic-120-clone\.onrender\.com/);
  assert.match(csp, /wasm-unsafe-eval/);
  assert.doesNotMatch(csp, /'unsafe-eval'/);
});
