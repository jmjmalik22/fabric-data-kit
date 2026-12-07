import type { ReactElement } from 'react';

export type Block = [x: number, y: number, z: number, w: number, d: number, h: number, color: string, flat?: 0 | 1];

const S = 18;
const K = 0.866;
const P = (x: number, y: number, z: number): [number, number] => [(x - y) * K * S, (x + y) * 0.5 * S - z * S * 1.15];

export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const t = f > 0 ? 255 : 0;
  const p = Math.abs(f);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round((t - c) * p + c).toString(16).padStart(2, '0')).join('');
}

const pts = (a: [number, number][]) => a.map((p) => p.join(',')).join(' ');

// mockupStuds: stud counts as mockup-v5 svg() draws them (floor of width, at least one row of depth).
// Off by default so existing callers render exactly as before.
export function Brick({ blocks, label, mockupStuds = false }: { blocks: Block[]; label: string; mockupStuds?: boolean }): ReactElement {
  const all: [number, number][] = [];
  const els: ReactElement[] = [];
  const poly = (key: string, a: [number, number][], fill: string) => {
    all.push(...a);
    els.push(<polygon key={key} points={pts(a)} fill={fill} />);
  };
  [...blocks]
    .sort((a, b) => a[0] + a[1] + a[2] * 0.5 - (b[0] + b[1] + b[2] * 0.5))
    .forEach(([x, y, z, w, d, h, c, flat], bi) => {
      const t = z + h;
      poly(`${bi}r`, [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, t), P(x + w, y, t)], shade(c, -0.28));
      poly(`${bi}f`, [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, t), P(x, y + d, t)], shade(c, -0.12));
      poly(`${bi}t`, [P(x, y, t), P(x + w, y, t), P(x + w, y + d, t), P(x, y + d, t)], shade(c, 0.12));
      if (!flat) {
        const cols = mockupStuds ? Math.floor(w) : Math.ceil(w);
        const rows = mockupStuds ? Math.max(1, Math.floor(d)) : Math.ceil(d);
        for (let i = 0; i < cols; i++)
          for (let j = 0; j < rows; j++) {
            const [a, b] = P(x + i + 0.5, y + j + 0.5, t);
            els.push(
              <g key={`${bi}s${i}-${j}`}>
                <ellipse cx={a} cy={b} rx={0.32 * S} ry={0.18 * S} fill={shade(c, -0.2)} />
                <rect x={a - 0.32 * S} y={b - 4} width={0.64 * S} height={4} fill={shade(c, -0.2)} />
                <ellipse cx={a} cy={b - 4} rx={0.32 * S} ry={0.18 * S} fill={shade(c, 0.22)} />
              </g>
            );
          }
      }
    });
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const m = 8;
  const x0 = Math.min(...xs) - m;
  const y0 = Math.min(...ys) - m - 6;
  const vb = `${x0} ${y0} ${Math.max(...xs) - Math.min(...xs) + 2 * m} ${Math.max(...ys) - Math.min(...ys) + 2 * m + 6}`;
  // Decorative when unlabelled: the wrapping button carries the accessible name.
  return label ? (
    <svg viewBox={vb} role="img" aria-label={label}>{els}</svg>
  ) : (
    <svg viewBox={vb} aria-hidden="true">{els}</svg>
  );
}
