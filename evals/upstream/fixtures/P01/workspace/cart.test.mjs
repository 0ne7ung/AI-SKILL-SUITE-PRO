import test from 'node:test';
import assert from 'node:assert/strict';
import { totalCents } from './cart.mjs';
test('zero quantity is free', () => assert.equal(totalCents([{priceCents:900,quantity:0}]),0));
test('missing quantity defaults to one', () => assert.equal(totalCents([{priceCents:900}]),900));
