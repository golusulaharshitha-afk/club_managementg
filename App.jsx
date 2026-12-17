import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import Manager from './Manager.jsx';

const clubRef = { path: '/clubs', label: 'name' };
const FIELDS = {
  clubs: [
    { key: 'name', label: 'Club name' },
    { key: 'category', label: 'Category', type: 'select', options: ['Technical', 'Cultural', 'Sports', 'Arts', 'Social service', 'Other'] },
    { key: 'coordinator', label: 'Coordinator', ref: { path: '/coordinators', label: 'name' }, opt: true },
    { key: 'foundedYear', label: 'Founded', type: 'number', opt: true },
    { key: 'description', label: 'Description', type: 'textarea', opt: true },
  ],
  events: [
    { key: 'title', label: 'Event' },
    { key: 'club', label: 'Club', ref: clubRef },
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'venue', label: 'Venue', opt: true },
    { key: 'capacity', label: 'Capacity', type: 'number', opt: true },
    { key: 'description', label: 'Description', type: 'textarea', opt: true, hide: true },
  ],
  activities: [
    { key: 'title', label: 'Activity' },
    { key: 'club', label: 'Club', ref: clubRef },
    { key: 'event', label: 'Linked event', ref: { path: '/events', label: 'title' }, opt: true },
    { key: 'type', label: 'Type', type: 'select', options: ['Workshop', 'Meeting', 'Competition', 'Outreach', 'Other'] },
    { key: 'date', label: 'Date', type: 'date', opt: true },
    { key: 'status', label: 'Status', type: 'select', options: ['planned', 'completed'] },
    { key: 'description', label: 'Description', type: 'textarea', opt: true, hide: true },
  ],
  people: [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'password', label: 'Password', type: 'password' },
    { key: 'rollNo', label: 'Roll no.', opt: true },
    { key: 'department', label: 'Department', opt: true },
    { key: 'year', label: 'Year', type: 'number', opt: true },
  ],
  memberships: [
    { key: 'club', label: 'Club', ref: clubRef },
    { key: 'student', label: 'Student', ref: { path: '/students', label: 'name' } },
    { key: 'status', label: 'Status', type: 'select', options: ['pending', 'approved', 'rejected'] },
  ],
};

function Login({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', rollNo: '', department: '' });
  const [err, setErr] = useState('');
  const nav = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const d = await api(`/auth/${mode}`, 'POST', f);
      localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user));
      onAuth(d.user); nav('/');
    } catch (x) { setErr(x.message); }
  };
  return (
    <main className="login">
      <div className="hero">
        <h1>Club Hub</h1>
        <p>Every club, member and event on campus, in one place.</p>
      </div>
      <form className="panel" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Log in' : 'Create student account'}</h2>
        {mode === 'register' && <>
          <label>Full name<input required value={f.name} onChange={set('name')} /></label>
          <label>Roll no.<input value={f.rollNo} onChange={set('rollNo')} /></label>
          <label>Department<input value={f.department} onChange={set('department')} /></label>
        </>}
        <label>Email<input type="email" required value={f.email} onChange={set('email')} /></label>
        <label>Password<input type="password" required minLength="6" value={f.password} onChange={set('password')} /></label>
        {err && <p className="err">{err}</p>}
        <button>{mode === 'login' ? 'Log in' : 'Sign up'}</button>
        <button type="button" className="ghost" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'New student? Create an account' : 'Have an account? Log in'}
        </button>
      </form>
    </main>
  );
}

function Dashboard({ user }) {
  const [s, setS] = useState(null);
  useEffect(() => { api('/stats').then(setS).catch(() => {}); }, []);
  if (!s) return <p className="muted">Loading…</p>;
  const stats = [['Clubs', s.clubs], ['Students', s.students], ['Events', s.events], ['Activities', s.activities], ['Active members', s.memberships]];
  return (
    <section>
      <h1>Welcome, {user.name}</h1>
      <div className="stats">{stats.map(([l, n]) => <div className="stat" key={l}><b>{n}</b><span>{l}</span></div>)}</div>
      <h2>Upcoming events</h2>
      <div className="panel">
        {s.upcoming.length === 0 ? <p className="muted pad">No upcoming events. Add one from the Events page.</p> :
          s.upcoming.map((e) => (
            <div className="item" key={e._id}>
              <div><b>{e.title}</b><br /><span className="muted">{e.club?.name} · {e.venue || 'Venue to be announced'}</span></div>
              <time>{new Date(e.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</time>
            </div>
          ))}
      </div>
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const logout = () => { localStorage.clear(); setUser(null); };
  if (!user) return <Routes><Route path="*" element={<Login onAuth={setUser} />} /></Routes>;

  const role = user.role, staff = role !== 'student', admin = role === 'admin';
  const joinBtn = (r) => role === 'student' && (
    <button onClick={() => api('/memberships', 'POST', { club: r._id }).then(() => alert('Request sent. A coordinator will review it.')).catch((e) => alert(e.message))}>
      Request to join
    </button>
  );
  const review = (r, load) => staff && r.status === 'pending' && ['approved', 'rejected'].map((st) => (
    <button key={st} className={st === 'approved' ? '' : 'ghost'} onClick={() => api(`/memberships/${r._id}`, 'PUT', { status: st }).then(load)}>
      {st === 'approved' ? 'Approve' : 'Reject'}
    </button>
  ));

  const links = [['/', 'Dashboard'], ['/clubs', 'Clubs'], ['/events', 'Events'], ['/activities', 'Activities'],
    ['/memberships', staff ? 'Memberships' : 'My memberships'], ...(staff ? [['/students', 'Students']] : []), ...(admin ? [['/coordinators', 'Coordinators']] : [])];

  return (
    <div className="shell">
      <nav>
        <strong className="brand">Club Hub</strong>
        {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        <div className="grow" />
        <small>{user.name} · {role}</small>
        <button className="ghost" onClick={logout}>Log out</button>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard user={user} />} />
          <Route path="/clubs" element={<Manager title="Clubs" path="/clubs" fields={FIELDS.clubs} canWrite={staff} canDelete={admin} actions={joinBtn} />} />
          <Route path="/events" element={<Manager title="Events" path="/events" fields={FIELDS.events} canWrite={staff} canDelete={admin} />} />
          <Route path="/activities" element={<Manager title="Activities" path="/activities" fields={FIELDS.activities} canWrite={staff} canDelete={admin} />} />
          <Route path="/memberships" element={<Manager title="Memberships" path="/memberships" fields={FIELDS.memberships} canWrite={staff} canDelete actions={review} empty="No memberships yet. Request to join a club from the Clubs page." />} />
          {staff && <Route path="/students" element={<Manager title="Students" path="/students" fields={FIELDS.people} canWrite canDelete={admin} />} />}
          {admin && <Route path="/coordinators" element={<Manager title="Coordinators" path="/coordinators" fields={FIELDS.people.slice(0, 3)} canWrite canDelete />} />}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}
