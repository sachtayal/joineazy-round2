import { useCallback, useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api.js';
import { useAuth, useToast } from '../context.jsx';
import { CourseCard, Empty, Icon, Modal, Ring, Skeleton, Spinner, StatTile, pct } from '../ui.jsx';

const tip = { contentStyle: { background: 'rgb(var(--surface))', border: '1px solid rgb(var(--line))', borderRadius: 12, color: 'rgb(var(--ink))' }, cursor: { fill: 'rgb(148 163 184 / .12)' } };
const axis = { tick: { fill: '#94a3b8', fontSize: 12 }, axisLine: false, tickLine: false };
const COLORS = ['#0B6E8A', '#FF6B4A', '#7C5CFF', '#10A37F', '#E6A700', '#DB2777'];

export default function ProfDash() {
  const { user } = useAuth();
  const push = useToast();
  const [courses, setCourses] = useState(null);
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ code: '', title: '', description: '', color: COLORS[0] });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try { const [c, o] = await Promise.all([api('/courses'), api('/analytics/overview')]); setCourses(c.courses); setData(o); }
    catch (e) { push(e.message, 'err'); setCourses([]); }
  }, [push]);
  useEffect(() => { load(); }, [load]);

  async function create(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try { await api('/courses', { method: 'POST', body: f }); push('Course created'); setOpen(false); setF({ code: '', title: '', description: '', color: COLORS[0] }); load(); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  const t = data?.totals;
  const split = data ? [
    { name: 'Acknowledged', v: data.split.acknowledged, c: '#10A37F' },
    { name: 'Pending', v: data.split.pending, c: '#0B6E8A' },
    { name: 'Overdue', v: data.split.overdue, c: '#DC2626' },
  ] : [];
  const rate = t ? pct(t.acknowledged, t.expected) : 0;

  return (
    <main className="page">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-bold text-brand">Professor dashboard</p><h1 className="text-3xl font-extrabold md:text-4xl">Welcome, {user.name.replace('Prof. ', '')}</h1></div>
        <button className="btn-primary" onClick={() => setOpen(true)}><Icon n="plus" s={16} />New course</button>
      </div>

      {!data ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div> : (
        <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Courses" value={t.courses} icon="book" />
          <StatTile label="Students" value={t.students} icon="users" tone="violet" />
          <StatTile label="Assignments" value={t.assignments} icon="chart" tone="coral" />
          <div className="card flex items-center gap-4"><Ring value={rate} size={64} stroke={8} /><div><p className="font-display text-lg font-extrabold">Completion</p><p className="text-xs text-muted">{t.acknowledged} of {t.expected} acknowledged</p></div></div>
        </div>
      )}

      {data && t.assignments > 0 && (
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          <div className="card lg:col-span-2">
            <h2 className="mb-1 text-lg font-extrabold">Acknowledgments, last 14 days</h2>
            <p className="mb-3 text-xs text-muted">How quickly submissions are being confirmed</p>
            <ResponsiveContainer width="100%" height={230}>
              <AreaChart data={data.timeline} margin={{ left: -20, right: 8 }}>
                <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0B6E8A" stopOpacity=".5" /><stop offset="1" stopColor="#0B6E8A" stopOpacity="0" /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity=".25" />
                <XAxis dataKey="day" {...axis} interval={2} /><YAxis allowDecimals={false} {...axis} />
                <Tooltip {...tip} /><Area type="monotone" dataKey="count" name="Acknowledged" stroke="#0B6E8A" strokeWidth={3} fill="url(#ag)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="card">
            <h2 className="mb-1 text-lg font-extrabold">Status split</h2>
            <p className="mb-2 text-xs text-muted">Across all assignments</p>
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie data={split} dataKey="v" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">{split.map((s) => <Cell key={s.name} fill={s.c} />)}</Pie>
                <Tooltip {...tip} /><Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="card lg:col-span-3">
            <h2 className="mb-3 text-lg font-extrabold">Progress per assignment</h2>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.perAssignment.map((a) => ({ ...a, name: `${a.course_code} · ${a.title.length > 16 ? a.title.slice(0, 15) + '…' : a.title}` }))} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity=".25" />
                <XAxis dataKey="name" {...axis} interval={0} tick={{ fill: '#94a3b8', fontSize: 11 }} /><YAxis allowDecimals={false} {...axis} />
                <Tooltip {...tip} /><Legend iconType="circle" />
                <Bar dataKey="acknowledged" name="Acknowledged" fill="#10A37F" radius={[8, 8, 0, 0]} />
                <Bar dataKey="expected" name="Expected" fill="#FFC145" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <h2 className="mb-4 mt-10 text-2xl font-extrabold">Courses you teach</h2>
      {!courses ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64" />)}</div>
        : !courses.length ? <Empty title="No courses yet" text="Create your first course, then share its join code with students."><button className="btn-primary" onClick={() => setOpen(true)}>Create a course</button></Empty>
        : <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{courses.map((c) => <CourseCard key={c.id} c={c} prof />)}</div>}

      <Modal open={open} onClose={() => setOpen(false)} title="New course">
        <form onSubmit={create} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label" htmlFor="cc">Code</label><input id="cc" className="input uppercase" placeholder="CS320" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} required /></div>
            <div className="col-span-2"><label className="label" htmlFor="ct">Title</label><input id="ct" className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></div>
          </div>
          <div><label className="label" htmlFor="cd">Description</label><textarea id="cd" rows={2} className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <div><span className="label">Theme colour</span><div className="flex gap-2">{COLORS.map((c) => <button type="button" key={c} onClick={() => setF({ ...f, color: c })} aria-label={`Colour ${c}`} className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-surface transition ${f.color === c ? 'ring-2 ring-ink' : ''}`} style={{ background: c }} />)}</div></div>
          {err && <p role="alert" className="text-sm font-medium text-bad">{err}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'Create course'}</button>
        </form>
      </Modal>
    </main>
  );
}
