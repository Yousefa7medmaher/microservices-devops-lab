import { api } from '../api.js';
import { Field, Loading, Problem, useAction } from '../parts.jsx';
import { useLoad, useStore } from '../store.jsx';

export default function Account() {
  const { signOut, say } = useStore();
  const { data, error, reload } = useLoad(() => api('/profile'), 'profile');
  const save = useAction(async (form) => {
    await api('/profile', { method: 'PUT', body: Object.fromEntries(new FormData(form)) });
    say('Changes saved');
  });

  if (error) return <Problem error={error} retry={reload} />;
  if (!data) return <Loading />;
  return (
    <div className="narrow">
      <h1>Your account</h1>
      <p>{data.email}</p>
      <form onSubmit={(e) => { e.preventDefault(); save.run(e.target); }}>
        <Field label="Name" name="name" required minLength={2} defaultValue={data.name} autoComplete="name" />
        <Field label="Phone" name="phone" type="tel" defaultValue={data.phone ?? ''} autoComplete="tel" />
        {save.error && <p className="error" role="alert">{save.error}</p>}
        <button className="button wide" disabled={save.busy}>Save changes</button>
      </form>
      <button className="link" onClick={signOut}>Sign out</button>
    </div>
  );
}
