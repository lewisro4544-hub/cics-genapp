import { useEffect, useState } from 'react';
import { CustomerPage } from './CustomerPage';
import { Dashboard } from './Dashboard';
import { PolicyPage } from './PolicyPage';
import { PolicyKind } from './fields';

const pages = ['home', 'customers', 'motor', 'endowment', 'house', 'commercial'] as const;
export type Page = (typeof pages)[number];
const labels: Record<Page, string> = {
  home: 'Home', customers: 'Customers', motor: 'Motor', endowment: 'Endowment', house: 'House',
  commercial: 'Commercial',
};

function pageFromHash(): Page {
  const name = window.location.hash.replace(/^#\/?/, '');
  return (pages as readonly string[]).includes(name) ? (name as Page) : 'home';
}

export function App() {
  const [page, setPage] = useState<Page>(pageFromHash);
  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const go = (next: Page) => {
    window.location.hash = `/${next}`;
    setPage(next);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <strong>GENAPP</strong>
          <span>General Insurance Administration</span>
        </div>
        <nav aria-label="Main">
          {pages.map((p) => (
            <button key={p} type="button" className={p === page ? 'pill active' : 'pill'}
              aria-current={p === page ? 'page' : undefined} onClick={() => go(p)}>
              {labels[p]}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {page === 'home' && <Dashboard go={go} />}
        {page === 'customers' && <CustomerPage />}
        {page !== 'home' && page !== 'customers' && <PolicyPage key={page} kind={page as PolicyKind} />}
      </main>
    </div>
  );
}
