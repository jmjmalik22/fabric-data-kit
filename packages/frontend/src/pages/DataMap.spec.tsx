import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Catalog, CatalogNode } from '../catalog/types';
import { DataMap } from './DataMap';

const n = (id: string, layer: CatalogNode['layer'], name: string, group: string | null = null, description: string | null = 'desc'): CatalogNode => ({
  id, layer, type: layer === 'source' ? 'Source' : layer === 'store' ? 'Lakehouse' : layer === 'model' ? 'SemanticModel' : 'Report', techName: `t_${id}`, name, description, refresh: null, group,
});
const reps = Array.from({ length: 8 }, (_, i) => n(`r${i}`, 'report', `Orders report ${i}`, i < 5 ? 'Finance' : 'Sales'));
const cat: Catalog = {
  nodes: [n('src', 'source', 'ERP system'), n('store', 'store', 'Main lakehouse', null, null), n('model', 'model', 'Orders model'), ...reps,
    n('xs', 'source', 'Weather feed'), n('xr', 'report', 'Weather summary', 'Other')],
  edges: [['src', 'store'], ['store', 'model'], ...reps.map((r): [string, string] => ['model', r.id]), ['xs', 'xr']],
};
const setup = () => {
  render(<DataMap tab="data" onTab={vi.fn()} cat={cat} />);
  return within(screen.getByRole('region', { name: 'Data map' }));
};
const card = (title: RegExp, c: Catalog) => {
  render(<DataMap tab="data" onTab={vi.fn()} cat={c} />);
  return within(screen.getByRole('region', { name: 'Data map' })).getByRole('button', { name: title });
};
const search = (v: string) => fireEvent.change(screen.getByLabelText('Search data'), { target: { value: v } });

const side = (name: RegExp) => fireEvent.click(within(screen.getByLabelText('Matching items')).getByRole('button', { name }));

describe('Fabric card', () => {
  it('stores and models fold into one Fabric card with counts', () => {
    const chart = setup();
    expect(chart.queryByRole('button', { name: /Main lakehouse/ })).toBeNull();
    expect(chart.queryByRole('button', { name: /Orders model/ })).toBeNull();
    expect(chart.getByRole('button', { name: /Fabric/ })).toHaveTextContent('1 storage area · 1 data model');
    expect(chart.queryByRole('heading', { name: /Shared rules/ })).toBeNull();
  });
  it('focusing a store lights the Fabric card; clicking Fabric clears focus', () => {
    const chart = setup();
    side(/Main lakehouse/);
    expect(chart.getByRole('button', { name: /Fabric/ })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chart.getByRole('button', { name: /Fabric/ }));
    expect(chart.getByRole('button', { name: /Finance · 5 reports/ })).toBeInTheDocument();
  });
});

describe('source focus', () => {
  it('shows the source card as Lands in 1 area, and its path continues past a non-shared store', () => {
    const chart = setup();
    expect(chart.getByRole('button', { name: /ERP system/ })).toHaveTextContent('Lands in 1 area');
    fireEvent.click(chart.getByRole('button', { name: /ERP system/ }));
    expect(chart.getByRole('button', { name: /Fabric/ })).toBeInTheDocument();
    expect(chart.getAllByRole('button', { name: /Orders report/ }).length).toBeGreaterThan(0);
    expect(screen.getByText(/It goes into Fabric/)).toBeInTheDocument();
  });
  it('focusing the store still shows its reports', () => {
    const chart = setup();
    side(/Main lakehouse/);
    expect(chart.getAllByRole('button', { name: /Orders report/ }).length).toBeGreaterThan(0);
  });
});

describe('DataMap', () => {
  it('overview shows group cards, and clicking one expands its reports', () => {
    const chart = setup();
    expect(chart.getByRole('button', { name: /Finance · 5 reports/ })).toBeInTheDocument();
    expect(chart.queryByRole('button', { name: /Orders report 0/ })).toBeNull();
    fireEvent.click(chart.getByRole('button', { name: /Finance · 5 reports/ }));
    expect(chart.getAllByRole('button', { name: /Orders report/ })).toHaveLength(5);
  });
  it('search shows only the matching chain; no match and clear behave', () => {
    const chart = setup();
    search('orders');
    expect(chart.getByRole('button', { name: /ERP system/ })).toBeInTheDocument();
    expect(chart.queryByRole('button', { name: /Weather/ })).toBeNull();
    search('zzz');
    expect(screen.getByText('Nothing yet for that. Ask the data team.')).toBeInTheDocument();
    search('');
    expect(screen.getByRole('region', { name: 'Data map' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Finance · 5 reports/ })).toBeInTheDocument();
  });
  it('+2 more reveals all 8 reports', () => {
    const chart = setup();
    search('orders');
    expect(chart.getAllByRole('button', { name: /Orders report/ })).toHaveLength(6);
    fireEvent.click(chart.getByRole('button', { name: '+2 more' }));
    expect(chart.getAllByRole('button', { name: /Orders report/ })).toHaveLength(8);
  });
  it('focusing a node without description shows Description coming; second click clears', () => {
    setup();
    side(/Main lakehouse/);
    expect(screen.getByText('Description coming')).toBeInTheDocument();
    side(/Main lakehouse/);
    expect(screen.queryByText('Description coming')).toBeNull();
  });
  it('changing focus collapses reports back to six', () => {
    const chart = setup();
    search('orders');
    fireEvent.click(chart.getByRole('button', { name: '+2 more' }));
    expect(chart.getAllByRole('button', { name: /Orders report/ })).toHaveLength(8);
    side(/Orders model/);
    expect(chart.getAllByRole('button', { name: /Orders report/ })).toHaveLength(6);
    expect(chart.getByRole('button', { name: '+2 more' })).toBeInTheDocument();
  });
  it('typing then clearing after a focus returns to the grouped overview', () => {
    const chart = setup();
    side(/Main lakehouse/);
    search('orders');
    search('');
    expect(chart.getByRole('button', { name: /Finance · 5 reports/ })).toBeInTheDocument();
    expect(screen.queryByText('Description coming')).toBeNull();
    expect(chart.getByRole('button', { name: /Weather feed/ })).toBeInTheDocument();
  });
});

describe('shared store left panel', () => {
  const sc: Catalog = {
    nodes: [n('a', 'source', 'Alpha'), n('b', 'source', 'Beta'), n('sh', 'store', 'Big lake'), n('rp', 'report', 'Aged thing', 'G'), n('lone', 'store', 'Lonely store', null, null)],
    edges: [['a', 'sh'], ['b', 'sh'], ['sh', 'rp']],
  };
  it('says what a report is built on and lists no sources', () => {
    render(<DataMap tab="data" onTab={vi.fn()} cat={sc} />);
    const chart = within(screen.getByRole('region', { name: 'Data map' }));
    fireEvent.click(chart.getByRole('button', { name: /G · 1 report/ }));
    fireEvent.click(chart.getByRole('button', { name: /Aged thing/ }));
    expect(screen.getByText(/Built on Big lake, which combines data from 2 systems\./)).toBeInTheDocument();
    expect(document.querySelector('p.like')!.textContent).not.toMatch(/Comes from/);
  });
  it('shared store focus says Comes from its direct sources', () => {
    render(<DataMap tab="data" onTab={vi.fn()} cat={sc} />);
    side(/Big lake/);
    expect(document.querySelector('p.like')!.textContent).toMatch(/Comes from Alpha, Beta/);
  });
  it('built on only names upstream shared stores', () => {
    const c: Catalog = {
      nodes: [n('a', 'source', 'Alpha'), n('b', 'source', 'Beta'), n('s1', 'store', 'Raw lake', null, null), n('s2', 'store', 'Gold house', null, null), n('m', 'model', 'Orphan model'), n('r', 'report', 'Orphan rep', 'G')],
      edges: [['a', 's1'], ['b', 's1'], ['s1', 's2'], ['m', 'r']],
    };
    render(<DataMap tab="data" onTab={vi.fn()} cat={c} />);
    side(/Raw lake/);
    expect(screen.queryByText(/Built on/)).toBeNull();
    side(/Gold house/);
    expect(screen.getByText(/Built on Raw lake, which combines data from 2 systems\./)).toBeInTheDocument();
    side(/Gold house/);
    side(/Orphan model/);
    expect(screen.getByText('Source not mapped yet.')).toBeInTheDocument();
  });
  it('does not repeat Comes from for a source', () => {
    render(<DataMap tab="data" onTab={vi.fn()} cat={sc} />);
    fireEvent.click(within(screen.getByRole('region', { name: 'Data map' })).getByRole('button', { name: /Alpha/ }));
    expect(document.querySelector('p.like')!.textContent).not.toMatch(/Comes from/);
  });
  it('says so when nothing upstream is mapped', () => {
    render(<DataMap tab="data" onTab={vi.fn()} cat={sc} />);
    side(/Lonely store/);
    expect(screen.getByText('Source not mapped yet.')).toBeInTheDocument();
  });
  it('uses singular for a one-report group card', () => {
    const c: Catalog = { nodes: [n('r', 'report', 'Solo', 'Grp')], edges: [] };
    const g = card(/Grp/, c);
    expect(g).toHaveTextContent('Grp · 1 report');
    expect(g).not.toHaveTextContent('1 reports');
  });
});

describe('focused path view', () => {
  it('focused reports sit under a heading for their group', () => {
    const region = setup();
    fireEvent.click(region.getByRole('button', { name: /ERP system/ }));
    fireEvent.click(region.getByRole('button', { name: '+2 more' }));
    expect(region.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)).toEqual(['Finance', 'Sales']);
  });
});
