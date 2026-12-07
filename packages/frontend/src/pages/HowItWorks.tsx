import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { catalog } from '../catalog';
import { Brick } from '../bricks/iso';
import { BELT_BLOCKS, MOCK_MODELS, truckBlocks } from '../bricks/models';
import { Shell, type Tab } from '../Shell';
import { STEPS } from './steps';

// Mockup-v5 page 1 (How Fabric works), ported. Lane and fly animation run imperatively inside effects.
const FLEET_COLORS = ['#c0392b', '#e67e22', '#27ae60', '#2e86de', '#8e44ad', '#16a085', '#d4ac0d'];
const LC = ['#c0392b', '#2e86de', '#27ae60'];
const T = 3600;
const RND: [number, number, number][] = Array.from({ length: 14 }, (_, i) => [(i * 37) % 23, 6 + ((i * 53) % 71), ((i * 71) % 90) - 45]);
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Mockup tick(): lane 0 scatters into a line, lane 1 loops with rungs.
function tickLanes(lanes: SVGSVGElement[], ms: number, still: boolean) {
  const ph = still ? 1 : (ms % T) / T;
  const p = ease(Math.min(1, ph / 0.7));
  const fade = still ? 1 : ph < 0.06 ? ph / 0.06 : ph > 0.94 ? (1 - ph) / 0.06 : 1;
  const tw = ms / 500;
  for (const sv of lanes) {
    const n = Number(sv.dataset.lane);
    let rung = '';
    sv.querySelectorAll('rect').forEach((r, i) => {
      const c = i % 3;
      const k = Math.floor(i / 3);
      let x0: number, y0: number, a0 = 0, x1: number, y1: number;
      if (n === 0) {
        [x0, y0, a0] = RND[i];
        x1 = 86 + (i % 2) * 12;
        y1 = 4 + Math.floor(i / 2) * 12;
      } else {
        x0 = 4 + k * 11;
        y0 = 18 + c * 24;
        const j = Math.floor(i / 2);
        const f = j * 0.95 + (still ? 0 : tw);
        const s = i % 2 ? 1 : -1;
        x1 = 50 + j * 11;
        y1 = 45 + s * 22 * Math.sin(f);
        if (i % 2) rung += `<line x1="${x1 + 4.5}" y1="${45 - 22 * Math.sin(f) + 3.5}" x2="${x1 + 4.5}" y2="${y1 + 3.5}" opacity="${p}"/>`;
      }
      const x = x0 + (x1 - x0) * p;
      const y = y0 + (y1 - y0) * p;
      const a = a0 * (1 - p);
      r.setAttribute('x', String(x));
      r.setAttribute('y', String(y));
      r.setAttribute('transform', `rotate(${a} ${x + 4.5} ${y + 3.5})`);
      r.setAttribute('fill', n === 0 ? FLEET_COLORS[i >> 1] : p > 0.5 ? (i % 2 ? '#ecf0f1' : '#27ae60') : LC[c]);
      r.setAttribute('opacity', String(fade));
    });
    const rg = sv.querySelector('.rungs');
    if (rg) rg.innerHTML = rung;
  }
}

function Lane({ n, cap, item }: { n: 0 | 1; cap: string; item: string }) {
  return (
    <div className="lane">
      <svg viewBox="-15 -5 150 100" data-lane={n}>
        {n === 1 && <g className="rungs" />}
        {Array.from({ length: n ? 12 : 14 }, (_, i) => (
          <rect key={i} width={9} height={7} rx={1.5} />
        ))}
      </svg>
      <b>{cap}</b>
      <small>{item}</small>
    </div>
  );
}

function Belt({ kind, cap }: { kind: 'built' | 'ask'; cap: string }) {
  return (
    <div className={`belt ${kind}`}>
      <Brick blocks={BELT_BLOCKS} label="" mockupStuds />
      {[0, 1, 2].map((j) =>
        kind === 'ask' ? (
          <i key={j} className={j === 1 ? 'ans' : undefined} style={{ background: '#fff', animationDelay: `${-j}s` }}>
            {j === 1 ? '✓' : '?'}
          </i>
        ) : (
          <i key={j} style={{ animationDelay: `${-j * 0.87}s` }} />
        )
      )}
      <b>{cap}</b>
    </div>
  );
}

export function HowItWorks({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const [sel, setSel] = useState(0);
  const lineRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<SVGSVGElement>(null);
  const sources = catalog.nodes.filter((n) => n.layer === 'source');
  const byLayer = (l: string) => catalog.nodes.filter((n) => n.layer === l).length;
  const counts = { sources: sources.length, models: byLayer('model'), reports: byLayer('report') };

  // Lane animation: one rAF loop, cancelled on unmount. Reduced motion draws a single static frame.
  useEffect(() => {
    const root = lineRef.current;
    if (!root) return;
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lanes = Array.from(root.querySelectorAll<SVGSVGElement>('svg[data-lane]'));
    let raf = 0;
    const frame = (ms: number) => {
      tickLanes(lanes, ms, still);
      if (!still) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Fly overlay: bricks arc from each truck to the lake. Recomputed on selection (the selected station moves) and on resize.
  useLayoutEffect(() => {
    const fly = () => {
      const L = lineRef.current;
      const sky = skyRef.current;
      if (!L || !sky) return;
      const o = L.getBoundingClientRect();
      const lake = L.querySelector('[data-st="1"] > svg')?.getBoundingClientRect();
      if (!lake) return;
      const trucks = L.querySelectorAll<HTMLElement>('.tr');
      const n = trucks.length;
      let g = '';
      trucks.forEach((t, k) => {
        const svgEl = t.querySelector('svg');
        if (!svgEl) return;
        const r = svgEl.getBoundingClientRect();
        const x1 = r.right - o.left - 6;
        const y1 = r.top + r.height * 0.35 - o.top;
        const x2 = lake.left + lake.width * 0.32 - o.left;
        const y2 = lake.top + lake.height * (0.3 + (0.3 * k) / Math.max(1, n - 1)) - o.top;
        const d = `M${x1},${y1} Q${(x1 + x2) / 2},${Math.min(y1, y2) - 26} ${x2},${y2}`;
        g += [0, 1]
          .map((j) => `<rect width="8" height="6" rx="1.5" x="-4" y="-3" fill="${t.dataset.c}"><animateMotion dur="2.4s" begin="${-(k * 0.34 + j * 1.2)}s" repeatCount="indefinite" path="${d}"/></rect>`)
          .join('');
      });
      sky.setAttribute('width', String(o.width));
      sky.setAttribute('height', String(o.height));
      sky.innerHTML = g;
    };
    fly();
    // The selected station moves with a CSS transition, so measure again once it settles.
    const settle = window.setTimeout(fly, 220);
    window.addEventListener('resize', fly);
    return () => {
      window.clearTimeout(settle);
      window.removeEventListener('resize', fly);
    };
  }, [sel]);

  const station = (i: number) => {
    const s = STEPS[i];
    return (
      <button type="button" className={`st${i === sel ? ' on' : ''}`} data-st={i} aria-label={s.n} aria-pressed={i === sel} onClick={() => setSel(i)}>
        <Brick blocks={MOCK_MODELS[s.id]} label="" mockupStuds />
        <span>{i + 1} · {s.n}</span>
        <em>{s.e}</em>
      </button>
    );
  };

  return (
    <Shell
      tab={tab}
      onTab={onTab}
      intro={
        <div className="how-intro">
          {STEPS.map((s, i) => (
            <div key={s.id} className={`istep${i === sel ? ' on' : ''}`} aria-hidden={i !== sel}>
              <div className="eyebrow">{s.w}</div>
              <h1>{s.t}</h1>
              <p>{s.d}</p>
              <p className="like">Like: {s.l[0]}<b>{s.l[1]}</b>{s.l[2]}</p>
              <span className="tag">{s.tag(counts)}</span>
            </div>
          ))}
        </div>
      }
      centre={
        <div className="how">
          <div className="line" ref={lineRef}>
            <div className="zone outside">
              <span className="lbl">Your systems</span>
              <button type="button" className={`st fleet${sel === 0 ? ' on' : ''}`} data-st={0} aria-label="Sources" aria-pressed={sel === 0} onClick={() => setSel(0)}>
                {sources.map((s, i) => {
                  const color = FLEET_COLORS[i % FLEET_COLORS.length];
                  return (
                    <span key={s.id} className="tr" data-c={color}>
                      <Brick blocks={truckBlocks(color)} label="" mockupStuds />
                      <small title={s.name}>{s.short ?? s.name}</small>
                    </span>
                  );
                })}
                <span>1 · Sources</span>
                <em>Outside Fabric</em>
              </button>
            </div>
            <div className="zone fabric">
              <span className="lbl">Microsoft Fabric</span>
              <span className="sub">Everything inside this box lives in Fabric</span>
              {station(1)}
              <Lane n={0} cap="Clean and sort" item="Notebooks" />
              {station(2)}
              <Lane n={1} cap="Link the pieces" item="Relationships" />
              {station(3)}
              <div className="fork">
                <div className="row">
                  <Belt kind="built" cap="Build the view" />
                  {station(4)}
                </div>
                <div className="row">
                  <Belt kind="ask" cap="Answer questions" />
                  {station(5)}
                </div>
              </div>
            </div>
            <svg className="sky" ref={skyRef} />
          </div>
          <p className="note">Read left to right: your systems sit outside Fabric; their trucks throw bricks into the lake inside Fabric, the lake takes everything, the shed sorts it by colour, the pieces link up like DNA, then become a finished product on display and feed an AI helper. Each station also names the real Fabric item.</p>
        </div>
      }
    />
  );
}
