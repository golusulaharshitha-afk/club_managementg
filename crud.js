import { Router } from 'express';
import { auth, allow, h } from './auth.js';

// Generic CRUD router with role checks. Options: populate, filter, read, write, remove, prep
export default (Model, o = {}) => {
  const r = Router();
  r.use(auth);
  const read = allow(...(o.read || ['admin', 'coordinator', 'student']));
  const write = allow(...(o.write || ['admin', 'coordinator']));
  const remove = allow(...(o.remove || ['admin']));
  const prep = async (b) => {
    b = Object.fromEntries(Object.entries(b).filter(([, v]) => v !== ''));
    return o.prep ? o.prep(b) : b;
  };
  r.get('/', read, h(async (q, s) =>
    s.json(await Model.find(o.filter || {}).populate(o.populate || []).sort('-createdAt'))));
  r.post('/', write, h(async (q, s) => {
    const doc = await Model.create(await prep(q.body));
    s.status(201).json(doc);
  }));
  r.put('/:id', write, h(async (q, s) => {
    const doc = await Model.findOneAndUpdate({ _id: q.params.id, ...(o.filter || {}) }, await prep(q.body),
      { new: true, runValidators: true });
    doc ? s.json(doc) : s.status(404).json({ message: 'Not found' });
  }));
  r.delete('/:id', remove, h(async (q, s) => {
    await Model.findOneAndDelete({ _id: q.params.id, ...(o.filter || {}) });
    s.json({ ok: true });
  }));
  return r;
};
