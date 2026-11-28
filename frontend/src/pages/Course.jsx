import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth, useToast } from '../context.jsx';
import { Avatar, Badge, Countdown, CoursePattern, Empty, Icon, Progress, Skeleton, TypeBadge, fmtDate } from '../ui.jsx';
import GroupPanel from './GroupPanel.jsx';
import AssignmentForm from './AssignmentForm.jsx';

export default function Course() {
  const { id } = useParams();
  const { user } = useAuth();
  const push = useToast();
  const prof = user.role === 'PROFESSOR';
  const [course, setCourse] = useState(null);
  const [items, setItems] = useState(null);
  const [people, setPeople] = useState([]);
  const [group, setGroup] = useState(null);
  const [tab, setTab] = useState('assignments');
  const [form, setForm] = useState({ open: false, editing: null });
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    try {
      const reqs = [api(`/courses/${id}`), api(`/assignments/course/${id}`), api(`/courses/${id}/people`)];
      if (!prof) reqs.push(api(`/groups/course/${id}/mine`));
      const [c, a, p, g] = await Promise.all(reqs);
      setCourse(c.course); setItems(a.assignments); setPeople(p.people); setGroup(g?.group ?? null);
    } catch (e) { if (e.status === 404) setMissing(true); else push(e.message, 'err'); }
  }, [id, prof, push]);
  useEffect(() => { load(); }, [load]);

  const toggle = async (a) => {
    try { await api(`/assignments/${a.id}`, { method: 'PUT', body: { ...a, status: a.status === 'OPEN' ? 'CLOSED' : 'OPEN' } }); push(a.status === 'OPEN' ? 'Assignment closed' : 'Assignment reopened'); load(); }
    catch (e) { push(e.message, 'err'); }
  };
  if (missing) return <main className="page"><Empty title="Course not found" text="It may have been removed, or you are not part of it."><Link to="/" className="btn-primary">Back to dashboard</Link></Empty></main>;
  if (!course) return <main className="page space-y-5"><Skeleton className="h-44" /><Skeleton className="h-64" /></main>;

  const tabs = [['assignments', 'Assignments', 'book'], ...(!prof ? [['group', 'My group', 'users']] : []), ['people', 'People', 'cap']];
  const done = prof ? course.acknowledged : (items || []).filter((a) => a.acknowledged_at).length;
  const total = prof ? course.expected : (items || []).length;

  return (
    <main className="page">
      <Link to={prof ? '/professor' : '/student'} className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-muted hover:text-ink"><Icon n="back" s={16} />Dashboard</Link>
      <header className="relative mb-6 overflow-hidden rounded-3xl text-white">
        <CoursePattern color={course.color} id={course.id} className="absolute inset-0 h-full w-full" />
        <div className="relative flex flex-wrap items-end justify-between gap-4 p-6 md:p-8">
          <div>
            <span className="chip bg-white/90 text-[#0f172a]">{course.code}</span>
            <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">{course.title}</h1>
            <p className="mt-1 max-w-xl text-sm text-white/80">{course.description || `Taught by ${course.professor_name}`}</p>
            <p className="mt-2 text-sm text-white/80">{course.professor_name} · {course.students} students</p>
          </div>
          <div className="w-56 rounded-2xl bg-black/25 p-4 backdrop-blur">
            <Progress done={done} total={total} label={prof ? 'Class completion' : 'Your progress'} />
            {prof && <button className="mt-3 flex w-full items-center justify-between rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold hover:bg-white/25" onClick={() => { navigator.clipboard?.writeText(course.join_code); push('Join code copied'); }}>Join code: {course.join_code}<Icon n="copy" s={14} /></button>}
          </div>
        </div>
      </header>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex gap-1 rounded-2xl bg-surface p-1 ring-1 ring-line" aria-label="Course sections">
          {tabs.map(([k, l, ic]) => <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${tab === k ? 'bg-brand text-white dark:text-[#06202a]' : 'text-muted hover:text-ink'}`}><Icon n={ic} s={16} />{l}</button>)}
        </nav>
        {prof && tab === 'assignments' && <button className="btn-primary" onClick={() => setForm({ open: true, editing: null })}><Icon n="plus" s={16} />New assignment</button>}
      </div>

      {tab === 'assignments' && (!items ? <Skeleton className="h-40" /> : !items.length
        ? <Empty title="No assignments yet" text={prof ? 'Publish the first assignment and students will see it instantly.' : 'Your professor has not posted anything yet.'}>{prof && <button className="btn-primary" onClick={() => setForm({ open: true, editing: null })}>New assignment</button>}</Empty>
        : <div className="stagger space-y-4">{items.map((a) => (
          <article key={a.id} className="card flex flex-wrap items-center gap-4 transition hover:shadow-lg">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2"><TypeBadge type={a.submission_type} />{a.status === 'CLOSED' && <span className="chip bg-line text-muted"><Icon n="lock" s={12} />Closed</span>}{!prof && <Badge status={a.my_status} />}{prof && <Countdown due={a.due_date} />}</div>
              <Link to={`/assignments/${a.id}`} className="text-lg font-extrabold hover:text-brand">{a.title}</Link>
              <p className="mt-0.5 text-sm text-muted">Due {fmtDate(a.due_date)}</p>
            </div>
            {prof ? (
              <>
                <div className="w-44"><Progress done={a.acknowledged} total={a.expected} label="Acknowledged" thin /></div>
                <div className="flex gap-2">
                  <Link className="btn-ghost !py-2" to={`/assignments/${a.id}`}><Icon n="chart" s={16} />Submissions</Link>
                  <button className="btn-ghost !px-2.5 !py-2" onClick={() => setForm({ open: true, editing: a })} aria-label="Edit"><Icon n="edit" s={16} /></button>
                  <button className="btn-ghost !px-2.5 !py-2" onClick={() => toggle(a)} aria-label={a.status === 'OPEN' ? 'Close' : 'Reopen'}><Icon n="lock" s={16} /></button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3"><Countdown due={a.due_date} hide={!!a.acknowledged_at} /><Link className="btn-primary !py-2" to={`/assignments/${a.id}`}>{a.acknowledged_at ? 'View' : 'Open'}<Icon n="arrow" s={16} /></Link></div>
            )}
          </article>))}</div>)}

      {tab === 'group' && !prof && <GroupPanel courseId={id} group={group} people={people} reload={load} />}

      {tab === 'people' && (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg text-xs uppercase tracking-wide text-muted"><tr><th className="p-4">Student</th><th className="p-4">Group</th><th className="hidden p-4 sm:table-cell">Email</th></tr></thead>
            <tbody className="divide-y divide-line">{people.map((p) => (
              <tr key={p.id}><td className="p-4"><span className="flex items-center gap-3"><Avatar name={p.name} size={30} leader={p.is_leader} /><b>{p.name}</b>{p.id === user.id && <span className="text-xs text-muted">(you)</span>}</span></td>
                <td className="p-4">{p.group_name ? <span className="chip bg-violet/15 text-violet">{p.group_name}</span> : <span className="text-muted">No group</span>}</td>
                <td className="hidden p-4 text-muted sm:table-cell">{p.email}</td></tr>))}</tbody>
          </table>
        </div>
      )}
      {prof && <AssignmentForm open={form.open} editing={form.editing} courseId={id} onClose={() => setForm({ open: false, editing: null })} onSaved={load} />}
    </main>
  );
}
