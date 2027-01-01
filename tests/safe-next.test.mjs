import assert from 'node:assert/strict';
import { test } from 'node:test';
import { safeNextPath } from '../lib/safe-next.js';

test('keeps paths on this site', () => {
  assert.equal(safeNextPath('/dashboard/messages'), '/dashboard/messages');
});

test('refuses addresses that leave this site', () => {
  for (const bad of [null, 'https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example']) {
    assert.equal(safeNextPath(bad), '/dashboard');
  }
});
