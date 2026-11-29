import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { resourceBudget } = await import(pathToFileURL('site/core/turbo-resources.js'));
assert.equal(resourceBudget({ busy: true }).prefetch, 0);
assert.equal(resourceBudget({ saveData: true }).updates, 0);
assert.equal(resourceBudget({ effectiveType: '4g' }).prefetch, 1);
assert.equal(resourceBudget({ hidden: true }).prefetch, 0);
console.log('Resource budget PASS');
