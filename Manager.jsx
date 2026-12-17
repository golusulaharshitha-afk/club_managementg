import { useEffect, useState } from 'react';
import { api } from './api.js';

// Reusable table + form for any resource. Field: {key,label,type,options,ref,opt,hide}
export default function Manager({ title, path, fields, canWrite, canDelete, actions, empty }) {
  const [rows, setRows] = useState([]);
  const [refs, setRefs] = useState({});
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');

  const load = () => api(path).then(setRows).catch((e) => setErr(e.message));
  useEffect(() => {
    setForm(null); setErr(''); load();
    fields.filter((f) => f.ref).forEach((f) =>
      api(f.ref.path).then((d) => setRefs((r) => ({ ...r, [f.key]: d }))).catch(() => {}));
  }, [path]);

  const show = (r, f) => {
    const v = r[f.key];
    if (f.ref) return v?.[f.ref.label] || '—';
    if (f.type === 'date') return v ? new Date(v).toLocaleDateString() : '—';
    if (f.key === 'status') return <span className={'tag ' + v}>{v}</span>;
    return v ?? '—';
  };
  const edit = (r) => {
    const o = { _id: r._id };
    fields.forEach((f) => {
      let v = r[f.key];
      if (f.ref) v = v?._id || '';
      if (f.type === 'date' && v) v = v.slice(0, 10);
      o[f.key] = f.type === 'password' ? '' : v ?? '';
    });
    setForm(o);
  };
  const set = (k, v) => setForm({ ...form, [k]: v });
  const save = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const { _id, ...body } = form;
      await api(_id ? `${path}/${_id}` : path, _id ? 'PUT' : 'POST', body);
      setForm(null); load();
    } catch (x) { setErr(x.message); }
  };
  const del = async (r) => {
    if (!confirm('Delete this record? This cannot be undone.')) return;
    try { await api(`${path}/${r._id}`, 'DELETE'); load(); } catch (x) { setErr(x.message); }
  };
  const blank = () => setForm(Object.fromEntries(fields.map((f) => [f.key, ''])));
  const cols = fields.filter((f) => !f.hide && f.type !== 'password');

  return (
    <section>
      <div className="bar">
        <h1>{title}</h1>
        {canWrite && !form && <button onClick={blank}>Add {title.replace(/s$/, '').toLowerCase()}</button>}
      </div>
      {err && <p className="err">{err}</p>}
      {form && (
        <form className="panel form" onSubmit={save}>
          {fields.map((f) => (
            <label key={f.key} className={f.type === 'textarea' ? 'wide' : ''}>{f.label}
              {f.type === 'textarea' ? (
                <textarea rows="3" value={form[f.key]} onChange={(e) => set(f.key, e.target.value)} />
              ) : f.ref || f.type === 'select' ? (
                <select value={form[f.key]} required={!f.opt} onChange={(e) => set(f.key, e.target.value)}>
                  <option value="">Select…</option>
                  {f.ref
                    ? (refs[f.key] || []).map((o) => <option key={o._id} value={o._id}>{o[f.ref.label]}</option>)
                    : f.options.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : (
                <input type={f.type || 'text'} value={form[f.key]}
                  required={f.type === 'password' ? !form._id : !f.opt}
                  placeholder={f.type === 'password' && form._id ? 'Leave blank to keep current' : ''}
                  onChange={(e) => set(f.key, e.target.value)} />
              )}
            </label>
          ))}
          <div className="wide row">
            <button type="submit">{form._id ? 'Save changes' : 'Create'}</button>
            <button type="button" className="ghost" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}
      <div className="panel scroll">
        {rows.length === 0 ? <p className="muted pad">{empty || 'Nothing here yet.'}</p> : (
          <table>
            <thead><tr>{cols.map((f) => <th key={f.key}>{f.label}</th>)}<th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id}>
                  {cols.map((f) => <td key={f.key}>{show(r, f)}</td>)}
                  <td className="row end">
                    {actions?.(r, load)}
                    {canWrite && <button className="ghost" onClick={() => edit(r)}>Edit</button>}
                    {canDelete && <button className="danger" onClick={() => del(r)}>Delete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
