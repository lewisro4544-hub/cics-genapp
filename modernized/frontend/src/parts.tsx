import { ApiError, Values } from './api';
import { FieldDef } from './fields';

export type Result = { kind: 'success' | 'error'; text: string; details?: string[] } | null;

export function errorResult(e: unknown): Result {
  if (e instanceof ApiError) {
    return { kind: 'error', text: `[RC ${e.returnCode}] ${e.message}`, details: e.details };
  }
  return { kind: 'error', text: '[RC 90] The request could not be completed' };
}

export function Tabs<T extends string>({ modes, mode, onChange }: {
  modes: readonly T[]; mode: T; onChange: (m: T) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {modes.map((m) => (
        <button key={m} type="button" role="tab" aria-selected={m === mode} data-testid={`mode-${m.toLowerCase()}`}
          className={m === mode ? 'tab active' : 'tab'} onClick={() => onChange(m)}>
          {m}
        </button>
      ))}
    </div>
  );
}

export function Input({ name, label, value, onChange, max, readOnly }: {
  name: string; label: string; value: string; onChange?: (v: string) => void; max?: number; readOnly?: boolean;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input name={name} data-testid={`field-${name}`} value={value} readOnly={readOnly}
        maxLength={max ? max + 5 : undefined} onChange={(e) => onChange?.(e.target.value)} />
    </label>
  );
}

export function FieldGrid({ fields, values, onChange, readOnly }: {
  fields: FieldDef[]; values: Values; onChange: (name: string, v: string) => void; readOnly?: boolean;
}) {
  return (
    <div className="fields">
      {fields.map((f) => (
        <Input key={f.name} name={f.name} label={f.label} max={f.max} value={values[f.name] ?? ''}
          readOnly={readOnly || f.readOnly} onChange={(v) => onChange(f.name, v)} />
      ))}
    </div>
  );
}

export function ResultCard({ result }: { result: Result }) {
  return (
    <section className={`card result ${result?.kind === 'error' ? 'accent-red' : 'accent-green'}`}>
      <h2>Result state</h2>
      <p data-testid="result" role="status" className={result ? result.kind : 'muted'}>
        {result ? result.text : 'No request has been made yet.'}
      </p>
      {result?.details && result.details.length > 0 && (
        <ul data-testid="result-details">{result.details.map((d) => <li key={d}>{d}</li>)}</ul>
      )}
    </section>
  );
}
