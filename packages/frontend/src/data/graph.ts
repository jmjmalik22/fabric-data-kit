import type { Catalog, CatalogNode, Layer } from '../catalog/types';

export interface GroupCard { layer: Layer; group: string; count: number; nodeIds: string[] }

/** Everything upstream and downstream of `start` (not siblings). */
export function reach(edges: [string, string][], start: string[]): Set<string> {
  const down = new Map<string, string[]>();
  const up = new Map<string, string[]>();
  for (const [a, b] of edges) {
    down.set(a, [...(down.get(a) ?? []), b]);
    up.set(b, [...(up.get(b) ?? []), a]);
  }
  const seen = new Set(start);
  for (const adj of [down, up]) {
    const todo = [...start];
    const done = new Set(start);
    while (todo.length) {
      for (const t of adj.get(todo.pop()!) ?? []) {
        seen.add(t);
        if (!done.has(t)) {
          done.add(t);
          todo.push(t);
        }
      }
    }
  }
  return seen;
}

/** `start` plus everything reachable by following edges forward. */
export function downstream(edges: [string, string][], start: string[]): Set<string> {
  const seen = new Set(start);
  const todo = [...start];
  while (todo.length) {
    const x = todo.pop()!;
    for (const [a, b] of edges) if (a === x && !seen.has(b)) { seen.add(b); todo.push(b); }
  }
  return seen;
}

export function overview(cat: Catalog): GroupCard[] {
  const out: GroupCard[] = [];
  const reports = new Map<string, GroupCard>();
  for (const n of cat.nodes) {
    if (n.layer !== 'report') {
      out.push({ layer: n.layer, group: n.name, count: 1, nodeIds: [n.id] });
      continue;
    }
    const g = n.group ?? 'Other';
    let c = reports.get(g);
    if (!c) {
      c = { layer: 'report', group: g, count: 0, nodeIds: [] };
      out.push(c);
      reports.set(g, c);
    }
    c.count++;
    c.nodeIds.push(n.id);
  }
  return out;
}

export const REPORT_LIMIT = 6;

/** Distinct source nodes that reach each store upstream (full reach). */
export function storeSources(cat: Catalog): Map<string, string[]> {
  const layer = new Map(cat.nodes.map((n) => [n.id, n.layer]));
  const out = new Map<string, string[]>();
  for (const n of cat.nodes) {
    if (n.layer !== 'store') continue;
    out.set(n.id, [...reach(cat.edges, [n.id])].filter((x) => layer.get(x) === 'source' && downstream(cat.edges, [x]).has(n.id)));
  }
  return out;
}

/** Stores fed by more than one distinct source. */
export const sharedStores = (cat: Catalog): Set<string> =>
  new Set([...storeSources(cat)].filter(([, s]) => s.length > 1).map(([id]) => id));

/** Path set for a focus. Walks never cross a source -> shared-store edge, except the first hop from that source. */
export function pathReach(cat: Catalog, start: string[]): Set<string> {
  const layer = new Map(cat.nodes.map((n) => [n.id, n.layer]));
  const shared = sharedStores(cat);
  const edges = cat.edges.filter(([a, b]) => !(layer.get(a) === 'source' && shared.has(b)));
  const out = new Set<string>();
  for (const id of start) {
    if (layer.get(id) === 'source') {
      out.add(id);
      for (const [a, b] of cat.edges) {
        if (a !== id) continue; // a curated source -> model edge names what a shared store hides
        out.add(b);
        if (!shared.has(b)) downstream(edges, [b]).forEach((x) => out.add(x));
      }
    } else {
      reach(edges, [id]).forEach((x) => out.add(x));
      // a shared store focused directly still shows the systems that land in it
      if (shared.has(id)) for (const [a, b] of cat.edges) if (b === id && layer.get(a) === 'source') out.add(a);
    }
  }
  return out;
}

export function pathView(cat: Catalog, focus: string[], expanded: boolean): { nodes: CatalogNode[]; edges: [string, string][]; hiddenReports: number } {
  const r = pathReach(cat, focus);
  const all = cat.nodes.filter((n) => r.has(n.id));
  const reports = all.filter((n) => n.layer === 'report').sort((a, b) => (a.group ?? 'Other').localeCompare(b.group ?? 'Other') || a.name.localeCompare(b.name));
  const shown = expanded ? reports : reports.slice(0, REPORT_LIMIT);
  const drop = new Set(reports.filter((n) => !shown.includes(n)).map((n) => n.id));
  const nodes = all.filter((n) => !drop.has(n.id));
  const ids = new Set(nodes.map((n) => n.id));
  return { nodes, edges: cat.edges.filter(([a, b]) => ids.has(a) && ids.has(b)), hiddenReports: drop.size };
}
