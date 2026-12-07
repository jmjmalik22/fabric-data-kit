import { describe, it, expect } from 'vitest';
import { isHiddenByRule, mergeCatalog as merge } from './merge';
import { catalog } from './index';
import type { Curated, Generated, GeneratedItem, HideRules } from './types';

const defaultHide: HideRules = {
  exact: ['test', 'test1'],
  contains: ['staging', '[test]', '- copy', '_poc', '_dev'],
  startsWith: ['dev_'],
};
const mergeCatalog = (g: Generated, c: Curated) => merge(g, c, defaultHide);

const emptyCurated: Curated = { items: {}, sources: [], edges: [], groupRules: [] };

const item = (id: string, type: GeneratedItem['type'], name: string): GeneratedItem => ({
  id,
  type,
  name,
  workspaceId: 'ws',
});

const gen = (items: GeneratedItem[], edges: [string, string][] = []): Generated => ({
  generatedAt: '2026-12-03T00:00:00Z',
  items,
  edges,
  unlinked: [],
});

describe('isHiddenByRule', () => {
  it.each([
    'test',
    'Test1',
    'StagingLakehouseForDataflows_x',
    'Tents production [TEST]',
    'Stock Location Query - Copy',
    'dbt_x_poc',
    'Planning_agent_dev',
    'Dev_example',
  ])('hides %s', (name) => {
    expect(isHiddenByRule(name, defaultHide)).toBe(true);
  });

  it.each(['model_erp', 'lake_raw', 'Sample Orders', 'Stock Location Query'])(
    'keeps %s',
    (name) => {
      expect(isHiddenByRule(name, defaultHide)).toBe(false);
    },
  );
});

describe('isHiddenByRule (config rules)', () => {
  it('matches uppercase rule strings', () => {
    expect(isHiddenByRule('staging_x', { exact: [], contains: ['Staging'], startsWith: [] })).toBe(true);
  });

  it('hides by a configured contains rule', () => {
    expect(isHiddenByRule('Sales - Copy', { exact: [], contains: ['- copy'], startsWith: [] })).toBe(true);
  });

  it('has no built-in rules', () => {
    expect(isHiddenByRule('dev_sales', { exact: [], contains: [], startsWith: [] })).toBe(false);
  });

  it('keeps an item with curated hide:false even when a rule matches', () => {
    const c = merge(
      gen([item('s', 'Report', 'staging_orders')]),
      { ...emptyCurated, items: { s: { hide: false } } },
      { exact: [], contains: ['staging'], startsWith: [] },
    );
    expect(c.nodes.map((n) => n.id)).toEqual(['s']);
  });
});

describe('mergeCatalog', () => {
  it('keeps the duplicate with the lowest item id', () => {
    const c = mergeCatalog(
      gen([
        item('b', 'PaginatedReport', 'Product List Extract'),
        item('a', 'PaginatedReport', 'Product List Extract'),
      ]),
      emptyCurated,
    );
    expect(c.nodes.map((n) => n.id)).toEqual(['a']);
  });

  it('lets a curated hide:false on a dropped duplicate make it the kept one', () => {
    const c = mergeCatalog(
      gen([
        item('b', 'PaginatedReport', 'Product List Extract'),
        item('a', 'PaginatedReport', 'Product List Extract'),
      ]),
      { ...emptyCurated, items: { b: { hide: false } } },
    );
    expect(c.nodes.map((n) => n.id)).toEqual(['b']);
  });

  it('applies curated hide overrides both ways', () => {
    const c = mergeCatalog(
      gen([
        item('sm1', 'SemanticModel', 'model_main'),
        item('lh1', 'Lakehouse', 'Dev_example'),
      ]),
      {
        ...emptyCurated,
        items: {
          'SemanticModel:model_main': { hide: true },
          'Lakehouse:Dev_example': { hide: false },
        },
      },
    );
    expect(c.nodes.map((n) => n.id)).toEqual(['lh1']);
  });

  it('uses the Fabric name and null description without a curated entry', () => {
    const c = mergeCatalog(gen([item('lh1', 'Lakehouse', 'lake_raw')]), emptyCurated);
    expect(c.nodes[0].name).toBe('lake_raw');
    expect(c.nodes[0].techName).toBe('lake_raw');
    expect(c.nodes[0].description).toBeNull();
  });

  it('maps item types to layers', () => {
    const c = mergeCatalog(
      gen([
        item('lh', 'Lakehouse', 'lake_raw'),
        item('wh', 'Warehouse', 'store_main'),
        item('sm', 'SemanticModel', 'model_erp'),
        item('r', 'Report', 'Sales'),
        item('p', 'PaginatedReport', 'Product List Extract'),
      ]),
      { ...emptyCurated, sources: [{ id: 'source:erp', name: 'ERP', description: 'ERP system' }] },
    );
    const layers = Object.fromEntries(c.nodes.map((n) => [n.id, n.layer]));
    expect(layers).toEqual({
      'source:erp': 'source',
      lh: 'store',
      wh: 'store',
      sm: 'model',
      r: 'report',
      p: 'report',
    });
    expect(c.nodes.find((n) => n.id === 'source:erp')?.type).toBe('Source');
  });

  describe('groups', () => {
    const rules = { ...emptyCurated, groupRules: [{ group: 'Finance', keywords: ['gl', 'trial balance'] }] };

    it('assigns a report to the first matching rule', () => {
      const c = mergeCatalog(gen([item('r', 'Report', 'GL Summary')]), rules);
      expect(c.nodes[0].group).toBe('Finance');
    });

    it('matches keywords as whole words, case-insensitively', () => {
      const c = mergeCatalog(
        gen([item('r1', 'Report', 'Global Sales'), item('r2', 'Report', 'Monthly TRIAL BALANCE')]),
        rules,
      );
      expect(c.nodes.map((n) => n.group)).toEqual(['Other', 'Finance']);
    });

    it('lets curated group win over rules', () => {
      const c = mergeCatalog(
        gen([item('r', 'Report', 'GL Summary')]),
        { ...rules, items: { r: { group: 'Sales' } } },
      );
      expect(c.nodes[0].group).toBe('Sales');
    });

    it('puts unmatched reports in Other and non-reports in null', () => {
      const c = mergeCatalog(
        gen([item('r', 'Report', 'Stock Cover'), item('lh', 'Lakehouse', 'GL Summary')]),
        rules,
      );
      expect(c.nodes.find((n) => n.id === 'r')?.group).toBe('Other');
      expect(c.nodes.find((n) => n.id === 'lh')?.group).toBeNull();
    });
  });

  it('combines generated and curated edges, deduped, dropping hidden or unknown ids', () => {
    const c = mergeCatalog(
      gen(
        [
          item('lh', 'Lakehouse', 'lake_raw'),
          item('rep', 'Report', 'Sales'),
          item('sm', 'SemanticModel', 'model_main'),
        ],
        [
          ['lh', 'rep'],
          ['lh', 'rep'],
          ['lh', 'sm'],
          ['lh', 'zzz'],
        ],
      ),
      {
        items: { 'SemanticModel:model_main': { hide: true } },
        sources: [{ id: 'source:erp', name: 'ERP', description: '' }],
        edges: [
          ['source:erp', 'lh'],
          ['lh', 'rep'],
          ['source:erp', 'sm'],
        ],
        groupRules: [],
      },
    );
    expect(c.edges).toEqual([
      ['lh', 'rep'],
      ['source:erp', 'lh'],
    ]);
  });
});

describe('real catalogue is consistent', () => {
  it('has known edge endpoints and a group on every report', () => {
    const ids = new Set(catalog.nodes.map((n) => n.id));
    for (const [a, b] of catalog.edges) {
      expect(ids.has(a), a).toBe(true);
      expect(ids.has(b), b).toBe(true);
    }
    for (const n of catalog.nodes.filter((n) => n.layer === 'report')) {
      expect(n.group, n.techName).toBeTruthy();
    }
  });
});
