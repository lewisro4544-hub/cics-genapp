import { useEffect, useState } from 'react';
import { call } from './api';
import type { Page } from './App';

const cards: { page: Page; title: string; text: string; note: string; accent: string }[] = [
  { page: 'customers', title: 'Customers', text: 'Inquire, add and update customer records (SSC1).',
    note: 'RC 01 not found • RC 98 validation', accent: 'blue' },
  { page: 'motor', title: 'Motor Policies', text: 'Inquire, add, update and delete motor cover (SSP1).',
    note: 'Optimistic timestamp conflict RC 02', accent: 'green' },
  { page: 'endowment', title: 'Endowment Policies', text: 'With-profits, equities and managed funds (SSP2).',
    note: 'Y/N flags, fund, term and sum assured', accent: 'purple' },
  { page: 'house', title: 'House Policies', text: 'Property cover for houses, flats and farms (SSP3).',
    note: 'Bedrooms, value and postcode', accent: 'orange' },
  { page: 'commercial', title: 'Commercial Policies', text: 'Search, add and delete commercial cover (SSP4).',
    note: 'No update in the base application', accent: 'red' },
];

type Stat = { requestId: string; succeeded: number; failed: number };

export function Dashboard({ go }: { go: (page: Page) => void }) {
  const [health, setHealth] = useState<'checking' | 'up' | 'down'>('checking');
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [stats, setStats] = useState<Stat[]>([]);

  useEffect(() => {
    call('GET', '/health').then(() => setHealth('up')).catch(() => setHealth('down'));
    call('GET', '/summary').then(setSummary).catch(() => setSummary(null));
    call<Stat[]>('GET', '/statistics').then(setStats).catch(() => setStats([]));
  }, []);

  return (
    <>
      <h1>GenApp dashboard</h1>
      <p className="subtitle">Insurance administration home with direct journeys into the five legacy menu areas.</p>
      <p>
        <span data-testid="backend-status" className={health === 'down' ? 'badge bad' : 'badge good'}>
          {health === 'up' ? 'Backend UP — genapp-backend' : health === 'down' ? 'Backend unavailable' : 'Checking backend…'}
        </span>
      </p>
      <div className="grid3">
        {cards.map((c) => (
          <button key={c.page} type="button" className={`card tile accent-${c.accent}`}
            data-testid={`tile-${c.page}`} onClick={() => go(c.page)}>
            <h2>{c.title}</h2>
            <p>{c.text}</p>
            <small>{c.note}</small>
          </button>
        ))}
        <section className="card accent-navy" data-testid="summary">
          <h2>Application data</h2>
          {summary ? (
            <ul className="plain">
              <li>Customers: {String(summary.customers)} (numbers {String(summary.lowCustomer)} to {String(summary.highCustomer)})</li>
              <li>Policies: {String(summary.policies)}</li>
              <li>New customer and policy numbers start at 1000001</li>
            </ul>
          ) : <p>Not available.</p>}
          {stats.length > 0 && (
            <table>
              <thead><tr><th>Request</th><th>Succeeded</th><th>Failed</th></tr></thead>
              <tbody>
                {stats.map((s) => (
                  <tr key={s.requestId}><td>{s.requestId}</td><td>{s.succeeded}</td><td>{s.failed}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
