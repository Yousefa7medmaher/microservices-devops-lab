import { test } from 'node:test';
import assert from 'node:assert/strict';
import { errorText, idOf, loadSession, money } from '../src/api.js';

test('one error string from four different answers', () => {
  assert.equal(errorText({ message: 'Cart is empty' }, 400), 'Cart is empty');
  assert.equal(errorText({ error: 'Product not found' }, 404), 'Product not found');
  assert.equal(errorText({ success: false, error: { message: 'Invalid token' } }, 401), 'Invalid token');
  assert.match(errorText(null, 502), /not answering/);
});

test('both id styles work', () => {
  assert.equal(idOf({ _id: 'a' }), 'a');
  assert.equal(idOf({ id: 'b' }), 'b');
});

test('an expired session counts as signed out', () => {
  const token = (exp) => `x.${btoa(JSON.stringify({ exp }))}.x`;
  let saved;
  globalThis.localStorage = { getItem: () => saved };
  saved = JSON.stringify({ token: token(1) });
  assert.equal(loadSession(), null);
  saved = JSON.stringify({ token: token(Date.now() / 1000 + 60) });
  assert.ok(loadSession());
  saved = 'broken';
  assert.equal(loadSession(), null);
});

test('money', () => {
  assert.equal(money(1250), '1,250 EGP');
  assert.equal(money(1250.5), '1,250.50 EGP');
});
