import { useState } from 'react';
import { call, Values } from './api';
import { fromRecord, PolicyKind, policyPages, toBody } from './fields';
import { errorResult, FieldGrid, Input, Result, ResultCard, Tabs } from './parts';

type Mode = 'Inquire' | 'Add' | 'Update' | 'Delete' | 'Search';

export function PolicyPage({ kind }: { kind: PolicyKind }) {
  const page = policyPages[kind];
  const modes: Mode[] = page.updatable ? ['Inquire', 'Add', 'Update', 'Delete'] : ['Inquire', 'Add', 'Delete', 'Search'];
  const [mode, setMode] = useState<Mode>('Inquire');
  const [customer, setCustomer] = useState('');
  const [policy, setPolicy] = useState('');
  const [postcode, setPostcode] = useState('');
  const [values, setValues] = useState<Values>({});
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<Result>) => {
    setBusy(true);
    try {
      setResult(await action());
    } catch (e) {
      setResult(errorResult(e));
    } finally {
      setBusy(false);
    }
  };
  const isNumber = (v: string) => /^\d{1,10}$/.test(v.trim());
  const keyError = (needPolicy: boolean): Result | null => {
    if (!isNumber(customer)) return { kind: 'error', text: '[RC 98] Customer number must be a whole number' };
    if (needPolicy && !isNumber(policy)) return { kind: 'error', text: '[RC 98] Policy number must be a whole number' };
    return null;
  };
  const base = () => `/customers/${customer.trim()}/policies/${kind}`;
  const load = (record: Record<string, unknown>) => {
    setCustomer(String(record.customerNumber));
    setPolicy(String(record.policyNumber));
    setValues(fromRecord(page.fields, record));
  };

  const inquire = () => run(async () => {
    const bad = keyError(true);
    if (bad) return bad;
    try {
      load(await call('GET', `${base()}/${policy.trim()}`));
    } catch (e) {
      setValues({});
      throw e;
    }
    return { kind: 'success', text: `${page.label} policy ${policy.trim()} found` };
  });
  const add = () => run(async () => {
    const bad = keyError(false);
    if (bad) return bad;
    const created = await call('POST', base(), toBody(page.fields, values));
    load(created);
    return { kind: 'success', text: `New ${page.label} Policy Inserted — policy number ${created.policyNumber}` };
  });
  const update = () => run(async () => {
    const bad = keyError(true);
    if (bad) return bad;
    const body = { ...toBody(page.fields, values), lastChanged: values.lastChanged ?? '' };
    load(await call('PUT', `${base()}/${policy.trim()}`, body));
    return { kind: 'success', text: `${page.label} Policy Updated` };
  });
  const remove = () => run(async () => {
    const bad = keyError(true);
    if (bad) return bad;
    await call('DELETE', `${base()}/${policy.trim()}`);
    setValues({});
    return { kind: 'success', text: `${page.label} Policy Deleted` };
  });
  const search = () => run(async () => {
    const query = new URLSearchParams();
    if (policy.trim()) query.set('policyNumber', policy.trim());
    else if (customer.trim()) query.set('customerNumber', customer.trim());
    else if (postcode.trim()) query.set('postcode', postcode.trim().toUpperCase());
    else return { kind: 'error', text: '[RC 98] Enter a policy number, a customer number or a postcode' };
    setRows([]);
    const found = await call<Record<string, unknown>[]>('GET', `/policies/commercial?${query}`);
    setRows(found);
    return { kind: 'success', text: `${found.length} commercial ${found.length === 1 ? 'policy' : 'policies'} found` };
  });

  return (
    <>
      <h1>{page.title}</h1>
      <p className="subtitle">{page.subtitle}</p>
      <Tabs modes={modes} mode={mode} onChange={(m) => { setMode(m); setResult(null); }} />
      <div className="columns">
        <div className="side">
          <section className={`card accent-${page.accent}`}>
            <h2>{mode === 'Search' ? 'Search keys' : 'Policy keys'}</h2>
            <div className="keys">
              <Input name="customerNumber" label="Customer number" value={customer} onChange={setCustomer} />
              <Input name="policyNumber" label="Policy number" value={policy} onChange={setPolicy}
                readOnly={mode === 'Add'} />
              {mode === 'Search' && (
                <Input name="searchPostcode" label="Postcode" value={postcode} onChange={setPostcode} />
              )}
              {mode === 'Search' ? (
                <button type="button" className="btn primary" data-testid="search" disabled={busy} onClick={search}>
                  Search
                </button>
              ) : mode !== 'Add' && (
                <button type="button" className="btn primary" data-testid="inquire" disabled={busy} onClick={inquire}>
                  Inquire
                </button>
              )}
            </div>
            {mode === 'Search' && (
              <p className="muted">Uses the first key entered: policy number, customer number, then postcode.</p>
            )}
            {mode === 'Add' && <p className="muted">The policy number is issued when the policy is added.</p>}
          </section>
          <ResultCard result={result} />
        </div>
        {mode === 'Search' ? (
          <section className={`card main-card accent-${page.accent}`}>
            <h2>Commercial search results</h2>
            {rows.length === 0 ? <p className="muted">No results to show.</p> : (
              <div className="table-wrap">
                <table data-testid="search-results">
                  <thead>
                    <tr><th>Policy</th><th>Customer no.</th><th>Address</th><th>Zipcode</th><th>Customer</th>
                      <th>Property type</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={String(r.policyNumber)}>
                        <td>{String(r.policyNumber)}</td><td>{String(r.customerNumber)}</td>
                        <td>{String(r.address)}</td><td>{String(r.postcode)}</td><td>{String(r.customer)}</td>
                        <td>{String(r.propertyType)}</td><td>{String(r.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <section className={`card main-card accent-${page.accent}`}>
            <h2>{page.title.replace('Policies', 'policy')} details</h2>
            <FieldGrid fields={page.fields} values={values} readOnly={mode === 'Inquire' || mode === 'Delete'}
              onChange={(name, v) => setValues((old) => ({ ...old, [name]: v }))} />
            <div className="actions">
              {mode === 'Add' && (
                <button type="button" className="btn primary" data-testid="add" disabled={busy} onClick={add}>
                  Add policy
                </button>
              )}
              {mode === 'Update' && (
                <button type="button" className="btn outline" data-testid="update" disabled={busy} onClick={update}>
                  Save update
                </button>
              )}
              {mode === 'Delete' && (
                <button type="button" className="btn danger" data-testid="delete" disabled={busy} onClick={remove}>
                  Delete policy
                </button>
              )}
              <button type="button" className="btn ghost" data-testid="clear"
                onClick={() => { setValues({}); setCustomer(''); setPolicy(''); setResult(null); }}>
                Clear
              </button>
              {!page.updatable && (
                <span className="error note">Update intentionally unavailable — SSP4 has no commercial update branch.</span>
              )}
            </div>
            {mode === 'Update' && (
              <p className="muted">Inquire the policy first: the update is refused if the policy changed since then.</p>
            )}
          </section>
        )}
      </div>
    </>
  );
}
