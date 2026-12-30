import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const modal = readFileSync(path.resolve('src/components/LegalModal.tsx'), 'utf8');
const footer = readFileSync(path.resolve('src/components/Footer.tsx'), 'utf8');

assert.match(modal, /Draft – pending owner approval/);
assert.match(modal, /not final legal advice/);
for (const label of ['Refund Policy', 'License', 'Privacy Policy', 'Terms of Service']) {
  assert.match(footer, new RegExp(label));
}
assert.match(modal, /refund/);
assert.match(modal, /license/);

console.log('LEGAL DRAFT CHECKS PASSED');
