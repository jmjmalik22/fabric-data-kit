const GUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

export function storeIndex(stores) {
  const m = new Map();
  for (const s of stores) {
    m.set(s.id.toLowerCase(), s.id);
    m.set(s.name.toLowerCase(), s.id);
  }
  return m;
}

export function linkDatasource(ds, index) {
  const d = ds?.connectionDetails ?? {};
  for (const k of [d.database, d.path, d.server]) {
    if (k && index.has(String(k).toLowerCase())) return index.get(String(k).toLowerCase());
  }
  return null;
}

export function linkFromTmdl(text, index) {
  const found = new Set();
  for (const g of text.match(GUID) ?? []) if (index.has(g.toLowerCase())) found.add(index.get(g.toLowerCase()));
  // ponytail: substring name match, may false-positive on short names; tighten if it does
  const lower = text.toLowerCase();
  for (const [k, id] of index) if (!/^[0-9a-f-]{36}$/.test(k) && lower.includes(`"${k}"`)) found.add(id);
  return [...found];
}
