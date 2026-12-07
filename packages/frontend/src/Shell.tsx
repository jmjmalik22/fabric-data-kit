import { useCallback, useEffect, useState, type ReactNode } from 'react';

export type Tab = 'how' | 'data';

const read = (): Tab => (location.hash === '#data' ? 'data' : 'how');

export function useHashTab(): [Tab, (t: Tab) => void] {
  const [tab, setTab] = useState<Tab>(read);
  useEffect(() => {
    const on = () => setTab(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const set = useCallback((t: Tab) => {
    location.hash = t;
    setTab(t);
  }, []);
  return [tab, set];
}

const TABS: [Tab, string][] = [['how', 'How Fabric works'], ['data', 'What data we have']];

export function Shell(props: { tab: Tab; onTab: (t: Tab) => void; intro: ReactNode; centre: ReactNode; sidebar?: ReactNode }) {
  // Tabs live in the header on every page so they never move; without a sidebar the page is full width.
  const full = props.sidebar == null;
  const tabs = (
    <div className="tabs">
      {TABS.map(([t, label]) => (
        <button key={t} type="button" className={props.tab === t ? 'on' : ''} aria-pressed={props.tab === t} onClick={() => props.onTab(t)}>
          {label}
        </button>
      ))}
    </div>
  );
  return (
    <div className={full ? 'kit kit-full' : 'kit'}>
      <header className="kit-top">
        <b>■ DATA KIT</b>
        <span className="pill">Fabric</span>
        {tabs}
      </header>
      <main className="stage">
        <div className="intro">{props.intro}</div>
        {props.centre}
      </main>
      {!full && (
        <aside>
          {props.sidebar}
        </aside>
      )}
    </div>
  );
}
