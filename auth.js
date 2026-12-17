import jwt from 'jsonwebtoken';
export const auth = (q, s, n) => {
  try { q.user = jwt.verify((q.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET); n(); }
  catch { s.status(401).json({ message: 'Please log in again' }); }
};
export const allow = (...roles) => (q, s, n) =>
  roles.includes(q.user.role) ? n() : s.status(403).json({ message: 'You do not have permission to do that' });
export const h = (fn) => (q, s) => fn(q, s).catch((e) =>
  s.status(400).json({ message: e.code === 11000 ? 'That record already exists' : e.message }));
