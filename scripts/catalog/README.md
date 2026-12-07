# Catalog generator

Builds `packages/frontend/src/catalog/catalog.generated.json` (items, edges, unlinked list).

Run (needs `az login`): `npm run catalog:generate` from the repo root.
Tests: `node --test scripts/catalog/*.test.mjs`.

Reads the workspaces listed in `kit.config.json` via the Fabric and Power BI REST APIs:
- item list, warehouse/lakehouse connection strings
- report -> semantic model links
- datasources of paginated reports and semantic models (falls back to the model definition via `getDefinition`)

Read-only: GET calls plus the read-only `getDefinition` POST. Nothing is created, changed or deleted, and tokens are never logged or saved.
Items whose calls fail (401/403/404) are logged and listed under `unlinked`. HTTP 429 is retried (max 3).
