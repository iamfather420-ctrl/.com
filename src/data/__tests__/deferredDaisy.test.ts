import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const app = readFileSync(path.resolve('src/App.tsx'), 'utf8');
assert.match(app, /lazy\(\(\) =>/);
assert.match(app, /import\('\.\/components\/SolvexHolographicGuide'\)/);
assert.match(app, /Open Daisy/);
assert.doesNotMatch(app, /import \{ SolvexHolographicGuide \}/);

console.log('DEFERRED DAISY LOAD CHECKS PASSED');
