const TYPES = ['Lakehouse', 'Warehouse', 'SemanticModel', 'Report', 'PaginatedReport'];

export function loadConfig(raw) {
  if (!Array.isArray(raw?.workspaces) || raw.workspaces.length === 0) {
    throw new Error('kit.config.json: add at least one workspace id to "workspaces"');
  }
  for (const t of raw.types ?? []) {
    if (!TYPES.includes(t)) throw new Error(`kit.config.json: unknown type "${t}"`);
  }
  if (!Array.isArray(raw.types) || raw.types.length === 0) {
    throw new Error('kit.config.json: "types" must list at least one of Lakehouse, Warehouse, SemanticModel, Report, PaginatedReport');
  }
  const h = raw.hide;
  if (!h || ['exact', 'contains', 'startsWith'].some((k) => !Array.isArray(h[k]))) {
    throw new Error('kit.config.json: "hide" needs arrays "exact", "contains" and "startsWith"');
  }
  return raw;
}
