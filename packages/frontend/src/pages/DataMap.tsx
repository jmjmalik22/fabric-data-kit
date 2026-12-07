import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Brick } from '../bricks/iso';
import { MODELS } from '../bricks/models';
import { catalog } from '../catalog';
import type { Catalog, CatalogNode, Layer } from '../catalog/types';
import { matches } from '../data/filter';
import { overview, pathReach, pathView, sharedStores, storeSources } from '../data/graph';
import { Shell, type Tab } from '../Shell';
import { DataSidebar } from './DataSidebar';

type Col = 'source' | 'fabric' | 'report';
const COLS: { col: Col; head: string }[] = [
  { col: 'source', head: 'Comes from' },
  { col: 'fabric', head: 'Fabric' },
  { col: 'report', head: 'You see it in' },
];
const colOf = (l: Layer): Col => (l === 'source' || l === 'report' ? l : 'fabric');
const FABRIC = 'fabric';
const plural = (c: number, w: string) => `${c} ${w}${c === 1 ? '' : 's'}`;
export const NO_MATCH = 'Nothing yet for that. Ask the data team.';

interface Card { key: string; layer: Layer; title: string; tech?: string; sub: string; blocks: keyof typeof MODELS; nodeId?: string; group?: string; child?: boolean; fabric?: boolean; lit?: boolean; head?: boolean }

const blocksFor = (n: CatalogNode): keyof typeof MODELS =>
  n.layer === 'source' ? 'src' : n.layer === 'store' ? (n.type === 'Warehouse' ? 'wh' : 'lake') : n.layer === 'model' ? 'model' : 'rep';

export function DataMap({ tab, onTab, cat = catalog }: { tab: Tab; onTab: (t: Tab) => void; cat?: Catalog }) {
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState<string | null>(null);
  const [expandedGroups, setExpanded] = useState<Set<string>>(new Set());
  const [showAllReports, setShowAll] = useState(false);
  const [paths, setPaths] = useState<{ key: string; d: string; lit: boolean }[]>([]);
  const chartRef = useRef<HTMLElement>(null);

  const byId = useMemo(() => new Map(cat.nodes.map((n) => [n.id, n])), [cat]);
  const sub = (n: CatalogNode) => {
    if (n.layer === 'source') {
      const c = cat.edges.filter(([a, b]) => a === n.id && byId.get(b)?.layer === 'store').length;
      return c ? `Lands in ${c} area${c === 1 ? '' : 's'}` : '';
    }
    return n.refresh ?? '';
  };
  const nodeCard = (n: CatalogNode): Card => ({ key: n.id, layer: n.layer, title: n.name, tech: n.techName, sub: sub(n), blocks: blocksFor(n), nodeId: n.id });

  const q = query.trim();
  const matching = useMemo(() => (q ? cat.nodes.filter((n) => matches(n, q)) : cat.nodes), [cat, q]);
  const pathMode = focus !== null || (q !== '' && matching.length > 0);
  const view = pathMode ? pathView(cat, focus ? [focus] : matching.map((n) => n.id), showAllReports) : null;

  const cards: Card[] = [];
  const edges: [string, string][] = [];
  let hidden = 0;
  if (view) {
    // reports sit under a heading for their group, like the overview
    let lastGroup: string | null = null;
    const byGroup = (a: CatalogNode, b: CatalogNode) => (a.group ?? 'Other').localeCompare(b.group ?? 'Other') || a.name.localeCompare(b.name);
    const reports = view.nodes.filter((n) => n.layer === 'report').sort(byGroup);
    for (const n of [...view.nodes.filter((x) => x.layer !== 'report'), ...reports]) {
      if (n.layer === 'report') {
        const g = n.group ?? 'Other';
        if (g !== lastGroup) cards.push({ key: `head:${g}`, layer: 'report', title: g, sub: '', blocks: 'rep', head: true });
        lastGroup = g;
        cards.push({ ...nodeCard(n), child: true });
      } else cards.push(nodeCard(n));
    }
    edges.push(...view.edges);
    hidden = view.hiddenReports;
  } else if (q === '') {
    const toCard = new Map<string, string>();
    for (const g of overview(cat)) {
      if (g.layer !== 'report') {
        toCard.set(g.nodeIds[0], g.nodeIds[0]);
        cards.push(nodeCard(byId.get(g.nodeIds[0])!));
        continue;
      }
      const key = `group:${g.group}`;
      g.nodeIds.forEach((id) => toCard.set(id, key));
      cards.push({ key, layer: 'report', title: `${g.group} · ${g.count} report${g.count === 1 ? '' : 's'}`, sub: '', blocks: 'rep', group: g.group });
      if (expandedGroups.has(g.group)) g.nodeIds.forEach((id) => cards.push({ ...nodeCard(byId.get(id)!), child: true }));
    }
    const seen = new Set<string>();
    for (const [a, b] of cat.edges) {
      const e: [string, string] = [toCard.get(a) ?? a, toCard.get(b) ?? b];
      if (!seen.has(e.join('>'))) {
        seen.add(e.join('>'));
        edges.push(e);
      }
    }
  }

  // Stores and models fold into one Fabric card; wires run source -> Fabric -> report.
  const fab = cards.filter((k) => colOf(k.layer) === 'fabric');
  const shown = cards.filter((k) => colOf(k.layer) !== 'fabric');
  if (fab.length) {
    const s = fab.filter((k) => k.layer === 'store').length;
    const m = fab.length - s;
    shown.push({
      key: FABRIC, layer: 'store', title: 'Fabric', blocks: 'lake', fabric: true, lit: fab.some((k) => k.nodeId === focus),
      sub: [s && plural(s, 'storage area'), m && plural(m, 'data model')].filter(Boolean).join(' · '),
    });
  }
  const inFab = new Set(fab.map((k) => k.key));
  const hops = edges.flatMap(([a, b]): [string, string][] =>
    [[inFab.has(a) ? FABRIC : a, inFab.has(b) ? FABRIC : b]]);
  const wires = [...new Map(hops.filter(([a, b]) => a !== b).map((e) => [e.join('>'), e])).values()];

  const sig = `${shown.map((c) => c.key).join('|')}#${wires.length}#${pathMode}`;
  useLayoutEffect(() => {
    const draw = () => {
      const cv = chartRef.current;
      if (!cv) return;
      const o = cv.getBoundingClientRect();
      const els = [...cv.querySelectorAll('[data-id]')];
      const box = (id: string) => els.find((e) => e.getAttribute('data-id') === id)?.getBoundingClientRect();
      const next: typeof paths = [];
      for (const [a, b] of wires) {
        const A = box(a);
        const B = box(b);
        if (!A || !B || (!A.width && !B.width)) continue; // jsdom / hidden: no layout
        const x1 = A.right - o.left, y1 = A.top + A.height / 2 - o.top, x2 = B.left - o.left, y2 = B.top + B.height / 2 - o.top, dx = (x2 - x1) / 2;
        next.push({ key: `${a}>${b}`, d: `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`, lit: pathMode });
      }
      setPaths(next);
    };
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
    // wires/pathMode are derived from the same inputs as sig
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  // Clicking the focused item clears the focus.
  const pick = (id: string) => {
    setFocus((f) => (f === id ? null : id));
    setShowAll(false);
  };
  const toggleGroup = (g: string) =>
    setExpanded((s) => {
      const t = new Set(s);
      if (!t.delete(g)) t.add(g);
      return t;
    });
  const onQuery = (v: string) => {
    setQuery(v);
    setFocus(null);
    setShowAll(false);
  };

  const fn = focus ? byId.get(focus) : undefined;
  let intro;
  if (fn) {
    const r = [...pathReach(cat, [fn.id])].map((i) => byId.get(i)).filter((x): x is CatalogNode => !!x);
    const srcs = fn.layer === 'source' ? [] : r.filter((x) => x.layer === 'source').map((x) => x.name);
    const shared = sharedStores(cat);
    const upstream = new Set<string>();
    const todo = [fn.id];
    while (todo.length) {
      const x = todo.pop()!;
      for (const [a, b] of cat.edges) if (b === x && !upstream.has(a)) { upstream.add(a); todo.push(a); }
    }
    const built = fn.layer === 'source' ? [] : r.filter((x) => x.layer === 'store' && upstream.has(x.id) && shared.has(x.id)).slice(0, 2);
    const srcCount = storeSources(cat);
    const unmapped = fn.layer !== 'source' && upstream.size === 0 && srcs.length === 0;
    const reps = r.filter((x) => x.layer === 'report').length;
    intro = (
      <>
        <div className="eyebrow">{[fn.group, fn.refresh && `updated ${fn.refresh.toLowerCase()}`].filter(Boolean).join(' · ') || (colOf(fn.layer) === 'fabric' ? 'In Fabric' : COLS.find((c) => c.col === fn.layer)!.head)}</div>
        <h1>{fn.name}</h1>
        <p>{fn.description ?? 'Description coming'}</p>
        {fn.layer === 'source' && <p>It goes into Fabric, where it is combined with data from other systems.</p>}
        {built.map((x) => (
          <p key={x.id}>
            Built on {x.name}, which combines data from {srcCount.get(x.id)!.length} systems.
          </p>
        ))}
        {unmapped && <p>Source not mapped yet.</p>}
        <p className="like">
          {srcs.length > 0 && (
            <>
              Comes from <b>{srcs.join(', ')}</b>
              {reps > 0 ? ', ' : '.'}
            </>
          )}
          {reps > 0 && (
            <>
              {srcs.length ? 'you' : 'You'} see it in <b>{reps} report{reps > 1 ? 's' : ''}</b>.
            </>
          )}
        </p>
      </>
    );
  } else {
    intro = (
      <>
        <div className="eyebrow">Data map</div>
        <h1>What data we have</h1>
        <p>Every box is something real. Lines show how data flows from your systems, through Fabric, into the reports you use.</p>
        <p className="like">
          Click any box to <b>follow its path</b>.
        </p>
      </>
    );
  }

  const centre =
    q !== '' && !pathMode ? (
      <p className="empty">{NO_MATCH}</p>
    ) : (
      <section ref={chartRef} className={`chart ${pathMode ? 'focus' : ''}`} aria-label="Data map">
        <svg className="wires" aria-hidden="true">
          {paths.map((p) => (
            <path key={p.key} className={`wire ${p.lit ? 'lit' : ''}`} d={p.d} />
          ))}
        </svg>
        {COLS.map((c) => (
          <div className="col" key={c.col}>
            <h3>{c.head}</h3>
            {shown
              .filter((k) => colOf(k.layer) === c.col)
              .map((k) => k.head ? (
                <h4 key={k.key} className="rgroup">{k.title}</h4>
              ) : (
                <button
                  key={k.key}
                  type="button"
                  data-id={k.key}
                  className={`node ${k.child ? 'child' : ''} ${(k.fabric ? k.lit : k.nodeId && k.nodeId === focus) ? 'lit' : ''}`}
                  aria-pressed={k.group ? expandedGroups.has(k.group) : k.fabric ? !!k.lit : k.nodeId === focus}
                  onClick={() => (k.group ? toggleGroup(k.group) : k.fabric ? (setFocus(null), setShowAll(false)) : pick(k.nodeId!))}
                >
                  <Brick blocks={MODELS[k.blocks]} label="" />
                  <span>
                    <b>{k.title}</b>
                    {k.tech && k.tech !== k.title && <small>{k.tech}</small>}
                    {k.sub && <small>{k.sub}</small>}
                  </span>
                </button>
              ))}
            {c.col === 'report' && hidden > 0 && (
              <button type="button" className="more" onClick={() => setShowAll(true)}>
                +{hidden} more
              </button>
            )}
          </div>
        ))}
      </section>
    );

  return <Shell tab={tab} onTab={onTab} intro={intro} centre={centre} sidebar={<DataSidebar query={query} onQuery={onQuery} nodes={matching} focus={focus} onPick={pick} />} />;
}
