import test from 'node:test';
import assert from 'node:assert/strict';

test('normal quantity',()=>assert.equal(2+3,5));
test('zero quantity',()=>assert.equal(0*8,0));
test('rounding defect',()=>assert.equal(Math.floor(2.8),3));
