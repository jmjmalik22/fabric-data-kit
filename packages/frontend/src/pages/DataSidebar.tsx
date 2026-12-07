import type { CatalogNode } from '../catalog/types';

const LAYER_LABEL = { source: 'Comes from', store: 'In Fabric', model: 'In Fabric', report: 'You see it in' };

export function DataSidebar(props: { query: string; onQuery: (q: string) => void; nodes: CatalogNode[]; focus: string | null; onPick: (id: string) => void }) {
  const groups = new Map<string, CatalogNode[]>();
  for (const n of props.nodes) {
    const g = n.layer === 'report' ? n.group ?? 'Other' : LAYER_LABEL[n.layer];
    groups.set(g, [...(groups.get(g) ?? []), n]);
  }
  return (
    <>
      <h2>Search</h2>
      <p className="sub">Find any dataset, report or system.</p>
      <input type="search" aria-label="Search data" placeholder="Search…" value={props.query} onChange={(e) => props.onQuery(e.target.value)} />
      <div aria-label="Matching items">
        {[...groups].map(([g, ns]) => (
          <div key={g}>
            <div className="group">{g}</div>
            {ns.map((n) => (
              <button key={n.id} type="button" className={`row ${props.focus === n.id ? 'on' : ''}`} aria-pressed={props.focus === n.id} onClick={() => props.onPick(n.id)}>
                <b>{n.name}</b>
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
