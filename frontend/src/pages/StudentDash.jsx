import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth, useToast } from '../context.jsx';
import { Countdown, CourseCard, Empty, Icon, Modal, Ring, Skeleton, Spinner, StatTile, pct } from '../ui.jsx';

export default function StudentDash() {
  const { user } = useAuth();
  const push = useToast();
  const [courses, setCourses] = useState(null);
  const [sum, setSum] = useState(null);
  const [q, setQ] = useState('');
  const [join, setJoin] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const [c, s] = await Promise.all([api('/courses'), api('/analytics/student')]);
      setCourses(c.courses); setSum(s);
    } catch (e) { push(e.message, 'err'); setCourses([]); }
  }, [push]);
  useEffect(() => { load(); }, [load]);

  async function doJoin(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try { const d = await api('/courses/join', { method: 'POST', body: { code } }); push(`Enrolled in ${d.course.title}`); setJoin(false); setCode(''); load(); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  const shown = (courses || []).filter((c) => `${c.title} ${c.code}`.toLowerCase().includes(q.toLowerCase()));
  const hour = new Date().getHours();

  return (
    <main className="page">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-brand">{hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}</p>
          <h1 className="text-3xl font-extrabold md:text-4xl">Hi {user.name.split(' ')[0]}, here is your semester</h1>
        </div>
        <button className="btn-primary" onClick={() => setJoin(true)}><Icon n="plus" s={16} />Join a course</button>
      </div>

      {!sum ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}</div> : (
        <div className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Courses" value={courses?.length || 0} icon="book" />
          <StatTile label="Acknowledged" value={sum.done} icon="check" tone="ok" />
          <StatTile label="Overdue" value={sum.overdue} icon="clock" tone="bad" />
          <div className="card flex items-center gap-4">
            <Ring value={pct(sum.done, sum.total)} size={64} stroke={8} />
            <div><p className="font-display text-lg font-extrabold">Overall</p><p className="text-xs text-muted">{sum.done} of {sum.total} assignments</p></div>
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold">My courses</h2>
            <div className="relative w-full sm:w-64"><Icon n="search" s={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-9" placeholder="Search courses" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search courses" /></div>
          </div>
          {!courses ? <div className="grid gap-5 sm:grid-cols-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-64" />)}</div>
            : !courses.length ? <Empty title="No courses yet" text="Ask your professor for a join code, then enrol with it."><button className="btn-primary" onClick={() => setJoin(true)}>Join a course</button></Empty>
            : !shown.length ? <Empty title="No matches" text="Try a different search." />
            : <div className="stagger grid gap-5 sm:grid-cols-2">{shown.map((c) => <CourseCard key={c.id} c={c} />)}</div>}
        </section>

        <aside>
          <h2 className="mb-4 text-2xl font-extrabold">Up next</h2>
          <div className="space-y-3">
            {!sum ? <Skeleton className="h-40" /> : !sum.upcoming.length ? <div className="card text-sm text-muted">You are all caught up. Nothing is waiting for you.</div>
              : sum.upcoming.map((a) => (
                <Link key={a.id} to={`/assignments/${a.id}`} className="card block !p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="flex items-center gap-2 text-xs font-bold" style={{ color: a.color }}><span className="h-2 w-2 rounded-full" style={{ background: a.color }} />{a.code}</div>
                  <p className="mt-1 font-bold leading-snug">{a.title}</p>
                  <div className="mt-2 flex items-center gap-2"><Countdown due={a.due_date} /><span className="text-xs text-muted">{a.submission_type === 'GROUP' ? 'Group' : 'Individual'}</span></div>
                </Link>
              ))}
          </div>
        </aside>
      </div>

      <Modal open={join} onClose={() => setJoin(false)} title="Join a course">
        <form onSubmit={doJoin} className="space-y-4">
          <p className="text-sm text-muted">Enter the join code your professor shared. Try <b>DBMS26</b>, <b>WEB26</b> or <b>ML26</b> with the demo data.</p>
          <div><label className="label" htmlFor="jc">Join code</label><input id="jc" className="input uppercase" value={code} onChange={(e) => { setCode(e.target.value); setErr(''); }} required autoFocus /></div>
          {err && <p role="alert" className="text-sm font-medium text-bad">{err}</p>}
          <button className="btn-primary w-full" disabled={busy || !code.trim()}>{busy ? <Spinner /> : 'Enrol'}</button>
        </form>
      </Modal>
    </main>
  );
}
