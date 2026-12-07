import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storeIndex, linkDatasource, linkFromTmdl } from './link.mjs';

const G = '11111111-2222-3333-4444-555555555555';
const idx = storeIndex([
  { id: 'wh1', name: 'store_ods', sqlEndpointConnectionString: 'x.datawarehouse.fabric.microsoft.com' },
  { id: G, name: 'lake_silver' },
]);

test('linkDatasource matches database name', () => {
  const ds = (database) => ({ datasourceType: 'Sql', connectionDetails: { server: 'x.datawarehouse.fabric.microsoft.com', database } });
  assert.equal(linkDatasource(ds('store_ods'), idx), 'wh1');
  assert.equal(linkDatasource(ds('STORE_ODS'), idx), 'wh1');
  assert.equal(linkDatasource(ds('nope'), idx), null);
});

test('linkFromTmdl finds GUIDs', () => {
  assert.deepEqual(linkFromTmdl(`Sql.Database("x", "${G.toUpperCase()}")`, idx), [G]);
});

test('linkFromTmdl finds database names', () => {
  assert.deepEqual(linkFromTmdl('Sql.Database("x", "store_ods")', idx), ['wh1']);
});
