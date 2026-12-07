import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from './config.mjs';

const hide = { exact: [], contains: [], startsWith: [] };

test('empty workspaces throws', () => {
  assert.throws(() => loadConfig({ workspaces: [], types: ['Report'], hide }), /add at least one workspace id/);
});

test('unknown type throws', () => {
  assert.throws(() => loadConfig({ workspaces: ['w'], types: ['Notebook'], hide }), /unknown type "Notebook"/);
});

test('valid config is returned unchanged', () => {
  const cfg = { workspaces: ['w'], types: ['Report'], hide };
  assert.deepEqual(loadConfig(cfg), cfg);
});

test('missing or empty types throws', () => {
  assert.throws(() => loadConfig({ workspaces: ['w'], hide }), /"types" must list at least one/);
  assert.throws(() => loadConfig({ workspaces: ['w'], types: [], hide }), /"types" must list at least one/);
});

test('partial hide block throws', () => {
  const msg = /"hide" needs arrays "exact", "contains" and "startsWith"/;
  assert.throws(() => loadConfig({ workspaces: ['w'], types: ['Report'] }), msg);
  assert.throws(() => loadConfig({ workspaces: ['w'], types: ['Report'], hide: { exact: [] } }), msg);
});
