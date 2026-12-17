import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Router } from 'express';
import { User, Club, Membership, Event, Activity } from './models.js';
import { auth, allow, h } from './auth.js';
import crud from './crud.js';

const app = express();
app.use(cors(), express.json());

// ---- Auth ----
const sign = (u) => ({
  token: jwt.sign({ id: u._id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '7d' }),
  user: { id: u._id, name: u.name, role: u.role },
});
app.post('/api/auth/register', h(async (q, s) => {
  const { name, email, password, rollNo, department, year } = q.body;
  if (!password || password.length < 6) throw new Error('Password must be at least 6 characters');
  const u = await User.create({ name, email, rollNo, department, year, role: 'student', password: await bcrypt.hash(password, 10) });
  s.status(201).json(sign(u));
}));
app.post('/api/auth/login', h(async (q, s) => {
  const u = await User.findOne({ email: (q.body.email || '').toLowerCase() }).select('+password');
  if (!u || !(await bcrypt.compare(q.body.password || '', u.password)))
    return s.status(401).json({ message: 'Wrong email or password' });
  s.json(sign(u));
}));

// ---- Resources ----
const hashPw = async (b) => {
  if (b.password) b.password = await bcrypt.hash(b.password, 10); else delete b.password;
  return b;
};
const staff = ['admin', 'coordinator'];
app.use('/api/clubs', crud(Club, { populate: [{ path: 'coordinator', select: 'name' }] }));
app.use('/api/events', crud(Event, { populate: [{ path: 'club', select: 'name' }] }));
app.use('/api/activities', crud(Activity, { populate: [{ path: 'club', select: 'name' }, { path: 'event', select: 'title' }] }));
app.use('/api/students', crud(User, { filter: { role: 'student' }, read: staff, prep: async (b) => hashPw({ ...b, role: 'student' }) }));
app.use('/api/coordinators', crud(User, { filter: { role: 'coordinator' }, read: staff, write: ['admin'], prep: async (b) => hashPw({ ...b, role: 'coordinator' }) }));

// ---- Memberships (students request / leave; staff approve) ----
const pop = (query) => query.populate('club', 'name').populate('student', 'name rollNo');
const m = Router();
m.use(auth);
m.get('/', h(async (q, s) =>
  s.json(await pop(Membership.find(q.user.role === 'student' ? { student: q.user.id } : {}).sort('-createdAt')))));
m.post('/', h(async (q, s) => {
  const b = q.user.role === 'student' ? { club: q.body.club, student: q.user.id, status: 'pending' } : q.body;
  s.status(201).json(await Membership.create(b));
}));
m.put('/:id', allow(...staff), h(async (q, s) =>
  s.json(await Membership.findByIdAndUpdate(q.params.id, q.body, { new: true, runValidators: true }))));
m.delete('/:id', h(async (q, s) => {
  const f = { _id: q.params.id, ...(q.user.role === 'student' && { student: q.user.id }) };
  await Membership.findOneAndDelete(f);
  s.json({ ok: true });
}));
app.use('/api/memberships', m);

// ---- Dashboard ----
app.get('/api/stats', auth, h(async (q, s) => {
  const [clubs, students, events, activities, memberships, upcoming] = await Promise.all([
    Club.countDocuments(), User.countDocuments({ role: 'student' }), Event.countDocuments(),
    Activity.countDocuments(), Membership.countDocuments({ status: 'approved' }),
    Event.find({ date: { $gte: new Date() } }).sort('date').limit(5).populate('club', 'name'),
  ]);
  s.json({ clubs, students, events, activities, memberships, upcoming });
}));

mongoose.connect(process.env.MONGO_URI)
  .then(() => app.listen(process.env.PORT || 5000, () => console.log('API running on port', process.env.PORT || 5000)))
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
