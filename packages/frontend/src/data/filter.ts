import type { CatalogNode } from '../catalog/types';

export function matches(node: CatalogNode, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [node.name, node.techName, node.description, node.group].some((s) => s?.toLowerCase().includes(q));
}
