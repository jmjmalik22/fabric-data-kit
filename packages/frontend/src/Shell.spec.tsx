import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Shell, useHashTab } from './Shell';

function Harness() {
  const [tab, setTab] = useHashTab();
  return <Shell tab={tab} onTab={setTab} intro={<p>intro</p>} centre={<p>centre-{tab}</p>} sidebar={<p>side</p>} />;
}

afterEach(() => { location.hash = ''; });

describe('Shell', () => {
  it('shows top bar and slots', () => {
    render(<Harness />);
    expect(screen.getByText(/DATA KIT/)).toBeInTheDocument();
    expect(screen.queryByText(/OUR DATA KIT/)).toBeNull();
    expect(screen.getByText('centre-how')).toBeInTheDocument();
  });
  it('clicking What data we have sets #data', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'What data we have' }));
    expect(location.hash).toBe('#data');
    expect(screen.getByText('centre-data')).toBeInTheDocument();
  });
  it('tabs sit in the header with or without a sidebar', () => {
    const { rerender } = render(<Shell tab="data" onTab={() => {}} intro={null} centre={null} sidebar={<p>side</p>} />);
    expect(screen.getByRole('button', { name: 'How Fabric works' }).closest('header')).not.toBeNull();
    rerender(<Shell tab="how" onTab={() => {}} intro={null} centre={null} />);
    expect(screen.getByRole('button', { name: 'How Fabric works' }).closest('header')).not.toBeNull();
  });
  it('loads #data and follows hashchange', () => {
    location.hash = '#data';
    render(<Harness />);
    expect(screen.getByText('centre-data')).toBeInTheDocument();
    act(() => { location.hash = '#how'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
    expect(screen.getByText('centre-how')).toBeInTheDocument();
  });
});
