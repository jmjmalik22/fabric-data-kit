import { describe, expect, it } from 'vitest';
import type { Catalog, CatalogNode } from '../catalog/types';
import { downstream, overview, pathReach, pathView, reach } from './graph';

const n = (id: string, layer: CatalogNode['layer'], group: string | null = null): CatalogNode => ({
  id, layer, type: layer === 'source' ? 'Source' : 'Report', techName: id, name: id, description: null, refresh: null, group,
});
const reports = Array.from({ length: 8 }, (_, i) => n(`r${i}`, 'report', i < 5 ? 'Finance' : 'Orders'));
const fixture: Catalog = {
  nodes: [n('src', 'source'), n('store', 'store'), n('model', 'model'), ...reports, n('xs', 'source'), n('xr', 'report', 'Other')],
  edges: [['src', 'store'], ['store', 'model'], ...reports.map((r): [string, string] => ['model', r.id]), ['xs', 'xr']],
};

describe('graph', () => {
  it('reach covers the whole chain only', () => {
    const r = reach(fixture.edges, ['store']);
    for (const id of ['src', 'model', ...reports.map((x) => x.id)]) expect(r.has(id)).toBe(true);
    expect(r.has('xs') || r.has('xr')).toBe(false);
  });
  it('pathView collapses reports beyond 6', () => {
    expect(pathView(fixture, ['store'], false).hiddenReports).toBe(2);
    expect(pathView(fixture, ['store'], true).hiddenReports).toBe(0);
  });
  it('overview groups reports', () => {
    expect(overview(fixture).find((c) => c.group === 'Finance')).toMatchObject({ count: 5, layer: 'report' });
  });
});

describe('downstream', () => {
  it('follows edges forward only, transitively', () => {
    const e: [string, string][] = [['a', 'b'], ['b', 'c'], ['x', 'b']];
    expect([...downstream(e, ['b'])].sort()).toEqual(['b', 'c']);
    expect([...downstream(e, ['a'])].sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('pathReach with shared stores', () => {
  const sh: Catalog = {
    nodes: [n('a', 'source'), n('b', 'source'), n('c', 'source'), n('shared', 'store'), n('solo', 'store'), n('rep', 'report', 'G'), n('rep2', 'report', 'G')],
    edges: [['a', 'shared'], ['b', 'shared'], ['shared', 'rep'], ['c', 'solo'], ['solo', 'rep2']],
  };
  it('report walk excludes sources behind a shared store', () => {
    const r = pathReach(sh, ['rep']);
    expect(r.has('shared')).toBe(true);
    expect(r.has('a') || r.has('b')).toBe(false);
  });
  it('focusing a shared store shows its direct sources', () => {
    const r = pathReach(sh, ['shared']);
    expect(r.has('a') && r.has('b') && r.has('rep')).toBe(true);
    expect(r.has('c')).toBe(false);
  });
  it('single-source store keeps its source', () => {
    expect(pathReach(sh, ['rep2']).has('c')).toBe(true);
  });
  it('source reaches a non-shared store and its report, but stops at a shared store', () => {
    expect([...pathReach(sh, ['c'])].sort()).toEqual(['c', 'rep2', 'solo']);
    expect([...pathReach(sh, ['a'])].sort()).toEqual(['a', 'shared']);
  });
  it('a curated source -> model edge links a source and its reports through a shared store', () => {
    const hinted: Catalog = {
      nodes: [...sh.nodes, n('m', 'model'), n('rep3', 'report', 'G')],
      edges: [...sh.edges, ['shared', 'm'], ['m', 'rep3'], ['a', 'm']],
    };
    expect(pathReach(hinted, ['a']).has('rep3')).toBe(true);
    expect(pathReach(hinted, ['a']).has('rep')).toBe(false);
    const back = pathReach(hinted, ['rep3']);
    expect(back.has('a')).toBe(true);
    expect(back.has('b')).toBe(false);
  });
});

describe('pathReach for a report', () => {
  it('a report focus reaches its model, store and source', () => {
    expect([...pathReach(fixture, ['r0'])].sort()).toEqual(['model', 'r0', 'src', 'store']);
  });
});
