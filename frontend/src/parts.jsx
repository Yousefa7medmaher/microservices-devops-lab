import { useState } from 'react';

// Product photo, or a painted initial when there is none (or the link is broken)
export function Picture({ src, title, large }) {
  const [broken, setBroken] = useState(null);
  const className = large ? 'picture large' : 'picture';
  if (src && broken !== src) return <img className={className} src={src} alt="" loading="lazy" onError={() => setBroken(src)} />;
  const tone = [...(title || '?')].reduce((sum, c) => sum + c.codePointAt(0), 0) % 4;
  return <div className={`${className} painted tone-${tone}`} aria-hidden="true">{(title || '?')[0].toUpperCase()}</div>;
}

export function Problem({ error, retry }) {
  return (
    <div className="empty" role="alert">
      <h2>{error.message}</h2>
      {retry && <button className="button" onClick={retry}>Try again</button>}
    </div>
  );
}

export const Loading = () => <p className="loading" role="status">Loading</p>;

export function Field({ label, hint, ...input }) {
  const Input = input.rows ? 'textarea' : 'input';
  return (
    <label className="field">
      <span>{label}</span>
      <Input {...input} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

// Runs an action, blocks a second click while it runs, and keeps its error
export function useAction(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (...args) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action(...args);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return { run, busy, error };
}

export function Quantity({ value, max = 99, onChange, disabled, name }) {
  return (
    <div className="quantity" role="group" aria-label={`Quantity of ${name}`}>
      <button type="button" aria-label="One less" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <output>{value}</output>
      <button type="button" aria-label="One more" disabled={disabled || value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}
