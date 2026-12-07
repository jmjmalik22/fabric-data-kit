export type ItemType = 'Lakehouse' | 'Warehouse' | 'SemanticModel' | 'Report' | 'PaginatedReport';
export interface HideRules { exact: string[]; contains: string[]; startsWith: string[] } // lowercase; from kit.config.json
export type Layer = 'source' | 'store' | 'model' | 'report';

export interface GeneratedItem { id: string; type: ItemType; name: string; workspaceId: string }
export interface Generated { generatedAt: string; items: GeneratedItem[]; edges: [string, string][]; unlinked: string[] } // edges by item id

export interface CuratedEntry { name?: string; description?: string; refresh?: string; group?: string; hide?: boolean }
export interface Curated {
  items: Record<string, CuratedEntry>; // key: item id, or `${type}:${name}`
  sources: { id: string; name: string; short?: string; description: string }[]; // id like 'source:erp'
  edges: [string, string][]; // add edges; ids are item ids or source ids
  groupRules: { group: string; keywords: string[] }[]; // reports only, first match wins
}

export interface CatalogNode {
  id: string;
  layer: Layer;
  type: ItemType | 'Source';
  techName: string;
  name: string;
  description: string | null;
  refresh: string | null;
  group: string | null;
  short?: string; // sources: compact label for tight spots (truck labels)
}
export interface Catalog { nodes: CatalogNode[]; edges: [string, string][] }
