import type {
  Catalog,
  CatalogNode,
  CuratedEntry,
  Curated,
  Generated,
  GeneratedItem,
  HideRules,
  ItemType,
  Layer,
} from './types';

export function isHiddenByRule(name: string, hide: HideRules): boolean {
  const n = name.toLowerCase();
  return (
    hide.exact.some((s) => s.toLowerCase() === n) ||
    hide.contains.some((s) => n.includes(s.toLowerCase())) ||
    hide.startsWith.some((s) => n.startsWith(s.toLowerCase()))
  );
}

const LAYER_BY_TYPE: Record<ItemType, Layer> = {
  Lakehouse: 'store',
  Warehouse: 'store',
  SemanticModel: 'model',
  Report: 'report',
  PaginatedReport: 'report',
};

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function ruleGroup(name: string, rules: Curated['groupRules']): string | null {
  for (const rule of rules) {
    for (const kw of rule.keywords) {
      if (new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i').test(name)) return rule.group;
    }
  }
  return null;
}

export function mergeCatalog(g: Generated, c: Curated, hide: HideRules): Catalog {
  const curatedFor = (item: GeneratedItem): CuratedEntry | undefined =>
    c.items[item.id] ?? c.items[`${item.type}:${item.name}`];

  // Duplicates (same type + name): keep the lowest id, unless a curated hide:false
  // is keyed by one of the members, which then becomes the kept one.
  const groups = new Map<string, GeneratedItem[]>();
  for (const item of g.items) {
    const key = `${item.type}:${item.name}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const keptIds = new Set<string>();
  for (const members of groups.values()) {
    const sorted = [...members].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const preferred = sorted.find((m) => c.items[m.id]?.hide === false);
    keptIds.add((preferred ?? sorted[0]).id);
  }

  // Hide: curated hide overrides the name rules.
  const visible = g.items.filter((item) => {
    if (!keptIds.has(item.id)) return false;
    const curatedHide = curatedFor(item)?.hide;
    return !(curatedHide ?? isHiddenByRule(item.name, hide));
  });

  const sourceNodes: CatalogNode[] = c.sources.map((s) => ({
    id: s.id,
    layer: 'source',
    type: 'Source',
    techName: s.name,
    name: s.name,
    short: s.short,
    description: s.description,
    refresh: null,
    group: null,
  }));

  const itemNodes: CatalogNode[] = visible.map((item) => {
    const cur = curatedFor(item);
    const layer = LAYER_BY_TYPE[item.type];
    const isReport = layer === 'report';
    return {
      id: item.id,
      layer,
      type: item.type,
      techName: item.name,
      name: cur?.name ?? item.name,
      description: cur?.description ?? null,
      refresh: cur?.refresh ?? null,
      group: isReport ? (cur?.group ?? ruleGroup(item.name, c.groupRules) ?? 'Other') : null,
    };
  });

  const nodes = [...sourceNodes, ...itemNodes];
  const nodeIds = new Set(nodes.map((n) => n.id));

  const seen = new Set<string>();
  const edges: [string, string][] = [];
  for (const [from, to] of [...g.edges, ...c.edges]) {
    if (!nodeIds.has(from) || !nodeIds.has(to)) continue;
    const key = `${from}\u0000${to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push([from, to]);
  }

  return { nodes, edges };
}
