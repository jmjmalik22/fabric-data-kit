// Read-only: GET calls plus POST getDefinition. Never writes to Fabric/Power BI.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { storeIndex, linkDatasource, linkFromTmdl } from './link.mjs';
import { loadConfig } from './config.mjs';

const { workspaces: WORKSPACES, types } = loadConfig(JSON.parse(readFileSync(new URL('../../kit.config.json', import.meta.url), 'utf8')));
const TYPES = new Set(types);
const FABRIC = 'https://api.fabric.microsoft.com/v1';
const PBI = 'https://api.powerbi.com/v1.0/myorg';
const OUT = new URL('../../packages/frontend/src/catalog/catalog.generated.json', import.meta.url);

const getAuth = (res) => execSync(`az account get-access-token --resource ${res} --query accessToken -o tsv`, { encoding: 'utf8' }).trim();
const auth = { fabric: getAuth('https://api.fabric.microsoft.com'), pbi: getAuth('https://analysis.windows.net/powerbi/api') };
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

async function call(url, method = 'GET', tries = 0) {
  const res = await fetch(url, { method, headers: { Authorization: `Bearer ${url.startsWith(PBI) ? auth.pbi : auth.fabric}` } });
  if (res.status === 429 && tries < 3) {
    await sleep(Number(res.headers.get('retry-after') ?? 5));
    return call(url, method, tries + 1);
  }
  return res;
}
async function json(url) {
  const res = await call(url);
  if (!res.ok) throw new Error(`${res.status} ${url.replace(/\/[0-9a-f-]{36}/g, '/{id}')}`);
  return res.json();
}

async function listItems(ws) {
  const out = [];
  let next = '';
  do {
    const r = await json(`${FABRIC}/workspaces/${ws}/items${next ? `?continuationToken=${encodeURIComponent(next)}` : ''}`);
    out.push(...r.value.filter((i) => TYPES.has(i.type)));
    next = r.continuationToken;
  } while (next);
  return out;
}

async function definitionText(ws, id) {
  let res = await call(`${FABRIC}/workspaces/${ws}/semanticModels/${id}/getDefinition`, 'POST');
  if (res.status === 202) {
    const loc = res.headers.get('location');
    for (let i = 0; i < 30; i++) {
      await sleep(Number(res.headers.get('retry-after') ?? 2));
      const st = await call(loc);
      if (!st.ok) throw new Error(`${st.status} getDefinition poll`);
      const body = await st.json();
      if (body.status === 'Succeeded') { res = await call(`${loc}/result`); break; }
      if (body.status === 'Failed') throw new Error('getDefinition failed');
    }
  }
  if (!res.ok) throw new Error(`${res.status} getDefinition`);
  const { definition } = await res.json();
  return definition.parts.map((p) => Buffer.from(p.payload, 'base64').toString('utf8')).join('\n');
}

// small-concurrency map
async function pool(list, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { await fn(list[i++]); } }));
}

const items = [], edges = [], unlinked = [];
const addEdge = (a, b) => { if (!edges.some(([x, y]) => x === a && y === b)) edges.push([a, b]); };

// pass 1: list everything and build one store index across workspaces (reports link to stores in the other workspace)
const perWs = [];
const stores = [];
for (const ws of WORKSPACES) {
  const list = (await listItems(ws)).map((i) => ({ id: i.id, type: i.type, name: i.displayName, workspaceId: ws }));
  items.push(...list);
  perWs.push([ws, list]);
  for (const s of list.filter((i) => i.type === 'Warehouse' || i.type === 'Lakehouse')) {
    try {
      const d = await json(`${FABRIC}/workspaces/${ws}/${s.type === 'Warehouse' ? 'warehouses' : 'lakehouses'}/${s.id}`);
      stores.push({ ...s, connectionString: d.properties?.connectionString, sqlEndpointConnectionString: d.properties?.sqlEndpointProperties?.connectionString });
    } catch (e) { console.warn(`warn: ${s.type}:${s.name} ${e.message}`); stores.push(s); }
  }
}
const idx = storeIndex(stores);

for (const [ws, list] of perWs) {
  const fail = (i, e) => { console.warn(`warn: ${i.type}:${i.name} ${e.message}`); unlinked.push(`${i.type}:${i.name}`); };

  const reportModel = new Map((await json(`${PBI}/groups/${ws}/reports`)).value.map((r) => [r.id, r.datasetId]));

  await pool(list.filter((i) => i.type === 'SemanticModel'), 4, async (m) => {
    try {
      const ds = (await json(`${PBI}/groups/${ws}/datasets/${m.id}/datasources`)).value;
      let ids = ds.map((d) => linkDatasource(d, idx)).filter(Boolean);
      if (!ids.length) ids = linkFromTmdl(await definitionText(ws, m.id), idx);
      ids.forEach((s) => addEdge(s, m.id));
      if (!ids.length) unlinked.push(`SemanticModel:${m.name}`);
    } catch (e) { fail(m, e); }
  });

  for (const r of list.filter((i) => i.type === 'Report')) {
    const model = reportModel.get(r.id);
    if (model && list.some((i) => i.id === model)) addEdge(model, r.id); else unlinked.push(`Report:${r.name}`);
  }

  await pool(list.filter((i) => i.type === 'PaginatedReport'), 4, async (r) => {
    try {
      const ds = (await json(`${PBI}/groups/${ws}/reports/${r.id}/datasources`)).value;
      const ids = [...new Set(ds.map((d) => linkDatasource(d, idx)).filter(Boolean))];
      ids.forEach((s) => addEdge(s, r.id));
      if (!ids.length) unlinked.push(`PaginatedReport:${r.name}`);
    } catch (e) { fail(r, e); }
  });
}

writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), items, edges, unlinked }, null, 2) + '\n');
const counts = {};
for (const i of items) counts[i.type] = (counts[i.type] ?? 0) + 1;
console.log('counts', counts, 'edges', edges.length, 'unlinked', unlinked.length);
console.log(unlinked.join('\n'));
