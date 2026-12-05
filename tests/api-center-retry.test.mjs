import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../site/core/api-center.js',import.meta.url),'utf8');
test('save failure does not clear password input and success requires id',()=>{assert.match(source,/if\(!saved\?\.id\)throw Error/);assert.match(source,/finally\{body\.key=''\}if\(current===epoch\)\{clearForm\(\)/);assert.doesNotMatch(source,/finally\{body\.key='';key\.value=''/)});
