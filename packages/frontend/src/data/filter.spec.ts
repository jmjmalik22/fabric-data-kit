import { describe, expect, it } from 'vitest';
import type { CatalogNode } from '../catalog/types';
import { matches } from './filter';

const node: CatalogNode = { id: '1', layer: 'store', type: 'Warehouse', techName: 'store_open', name: 'Open orders', description: 'Not shipped yet', refresh: null, group: 'Sales' };

describe('matches', () => {
  it('trims and case-folds', () => expect(matches(node, '  ORDERS ')).toBe(true));
  it('rejects non-matches', () => expect(matches(node, 'zzz')).toBe(false));
  it('matches techName, description, group', () => {
    expect(matches(node, 'STORE_OPEN')).toBe(true);
    expect(matches(node, 'shipped')).toBe(true);
    expect(matches(node, 'sales')).toBe(true);
  });
  it('empty query matches all', () => expect(matches(node, '  ')).toBe(true));
});
