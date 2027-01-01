import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { Field, useAction } from '../parts.jsx';
import { useStore } from '../store.jsx';

export default function SignIn() {
  const { user, signIn } = useStore();
  const from = useLocation().state?.from || '/';
  const [isNew, setIsNew] = useState(false);

  const submit = useAction(async (form) => {
    const { name, email, password } = Object.fromEntries(new FormData(form));
    if (isNew) await api('/register', { method: 'POST', body: { name, email, password } });
    await signIn(email, password);
  });

  if (user) return <Navigate to={from} replace />;
  return (
    <div className="narrow">
      <h1>{isNew ? 'Create an account' : 'Sign in'}</h1>
      <form onSubmit={(e) => { e.preventDefault(); submit.run(e.target); }}>
        {isNew && <Field label="Your name" name="name" required minLength={2} autoComplete="name" />}
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required minLength={6} hint={isNew ? 'At least 6 characters' : undefined} autoComplete={isNew ? 'new-password' : 'current-password'} />
        {submit.error && <p className="error" role="alert">{submit.error}</p>}
        <button className="button wide" disabled={submit.busy}>{isNew ? 'Create account' : 'Sign in'}</button>
      </form>
      <p>
        {isNew ? 'Already have an account?' : 'New here?'}{' '}
        <button className="link" onClick={() => setIsNew(!isNew)}>{isNew ? 'Sign in' : 'Create an account'}</button>
      </p>
    </div>
  );
}
