import { useState } from 'react';
import { call, Values } from './api';
import { customerFields, fromRecord, toBody } from './fields';
import { errorResult, FieldGrid, Input, Result, ResultCard, Tabs } from './parts';

const modes = ['Inquire', 'Add', 'Update'] as const;
type Mode = (typeof modes)[number];

export function CustomerPage() {
  const [mode, setMode] = useState<Mode>('Inquire');
  const [number, setNumber] = useState('');
  const [values, setValues] = useState<Values>({});
  const [loaded, setLoaded] = useState('');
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
  const load = (record: Record<string, unknown>) => {
    setNumber(String(record.customerNumber));
    setLoaded(String(record.customerNumber));
    setValues(fromRecord(customerFields, record));
  };
  const validNumber = /^\d{1,10}$/.test(number.trim());
  const needNumber = (): Result => ({ kind: 'error', text: '[RC 98] Customer number must be a whole number' });

  const inquire = () => run(async () => {
    if (!validNumber) return needNumber();
    try {
      load(await call('GET', `/customers/${number.trim()}`));
    } catch (e) {
      setValues({});
      setLoaded('');
      throw e;
    }
    return { kind: 'success', text: `Customer ${number.trim()} found` };
  });
  const add = () => run(async () => {
    const created = await call('POST', '/customers', toBody(customerFields, values));
    load(created);
    return { kind: 'success', text: `New Customer Inserted — customer number ${created.customerNumber}` };
  });
  const update = () => run(async () => {
    if (!validNumber) return needNumber();
    if (Number(number) !== Number(loaded)) {
      return { kind: 'error', text: `Inquire customer ${number.trim()} first, then change the details and save` };
    }
    load(await call('PUT', `/customers/${number.trim()}`, toBody(customerFields, values)));
    return { kind: 'success', text: 'Customer details updated' };
  });

  return (
    <>
      <h1>Customers</h1>
      <p className="subtitle">SSC1 customer inquire, add and update with legacy return-code handling.</p>
      <Tabs modes={modes} mode={mode} onChange={(m) => { setMode(m); setResult(null); }} />
      <div className="columns">
        <div className="side">
          <section className="card accent-blue">
            <h2>Customer keys</h2>
            <div className="keys">
              <Input name="customerNumber" label="Customer number" value={number} onChange={setNumber}
                readOnly={mode === 'Add'} />
              {mode !== 'Add' && (
                <button type="button" className="btn primary" data-testid="inquire" disabled={busy} onClick={inquire}>
                  Inquire
                </button>
              )}
            </div>
            {mode === 'Add' && <p className="muted">The customer number is issued when the customer is added.</p>}
          </section>
          <ResultCard result={result} />
        </div>
        <section className="card accent-blue main-card">
          <h2>Customer details</h2>
          <FieldGrid fields={customerFields} values={values} readOnly={mode === 'Inquire'}
            onChange={(name, v) => setValues((old) => ({ ...old, [name]: v }))} />
          <div className="actions">
            {mode === 'Add' && (
              <button type="button" className="btn primary" data-testid="add" disabled={busy} onClick={add}>
                Add customer
              </button>
            )}
            {mode === 'Update' && (
              <button type="button" className="btn outline" data-testid="update" disabled={busy} onClick={update}>
                Save update
              </button>
            )}
            <button type="button" className="btn ghost" data-testid="clear"
              onClick={() => { setValues({}); setNumber(''); setLoaded(''); setResult(null); }}>
              Clear
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
