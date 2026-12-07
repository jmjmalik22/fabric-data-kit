// Lists visible catalogue items with no description, and reports in group "Other". Never fails the build.
import { createServer } from 'vite';

try {
  const vite = await createServer({ root: 'packages/frontend', logLevel: 'silent', server: { middlewareMode: true }, appType: 'custom' });
  const { catalog } = await vite.ssrLoadModule('/src/catalog/index.ts');
  await vite.close();
  const missing = catalog.nodes.filter((n) => !n.description);
  const devMissing = missing.filter((n) => n.type !== 'PaginatedReport');
  const other = catalog.nodes.filter((n) => n.layer === 'report' && n.group === 'Other');
  console.log(`catalog:missing - ${missing.length} without description (${devMissing.length} outside paginated reports), ${other.length} reports in Other`);
  for (const n of devMissing) console.log(`  no description: ${n.type} ${n.techName}`);
  for (const n of other) console.log(`  Other: ${n.techName}`);
} catch (e) {
  console.log('catalog:missing skipped:', e.message);
}
process.exit(0);
