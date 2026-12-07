import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { catalog } from '../catalog';
import { HowItWorks } from './HowItWorks';

describe('HowItWorks', () => {
  it('has 6 stations and selecting one updates the heading', () => {
    render(<HowItWorks tab="how" onTab={vi.fn()} />);
    for (const n of ['Sources', 'Lakehouse', 'Warehouse', 'Semantic model', 'Reports', 'AI agents'])
      expect(screen.getByRole('button', { name: n })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Lakehouse' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Lakehouse');
    expect(screen.getByText('lake').tagName).toBe('B');
  });

  it('shows the catalogue semantic model count on the model step', () => {
    render(<HowItWorks tab="how" onTab={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Semantic model' }));
    expect(screen.getByText('In your Fabric: 4 semantic models')).toBeInTheDocument();
  });

  it('draws one truck per catalogue source and shows the catalogue report count', () => {
    const { container } = render(<HowItWorks tab="how" onTab={vi.fn()} />);
    const sources = catalog.nodes.filter((n) => n.layer === 'source');
    const reports = catalog.nodes.filter((n) => n.layer === 'report');
    expect(container.querySelectorAll('.tr')).toHaveLength(sources.length);
    expect(screen.getByText(`In your Fabric: ${reports.length} reports`)).toBeInTheDocument();
  });
});
