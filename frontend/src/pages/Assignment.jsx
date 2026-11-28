import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth, useToast } from '../context.jsx';
import { AnimatedCheck, Avatar, Badge, Confetti, Countdown, CoursePattern, Empty, Icon, Modal, Progress, Ring, Skeleton, Spinner, TypeBadge, fmtDate, pct } from '../ui.jsx';

function Hero({ a, back, children }) {
  return (
    <header className="relative mb-6 overflow-hidden rounded-3xl text-white">
      <CoursePattern color={a.course_color} id={a.course_id} className="absolute inset-0 h-full w-full" />
      <div className="relative p-6 md:p-8">
        <Link to={back} className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-white/80 hover:text-white"><Icon n="back" s={16} />{a.course_code} · {a.course_title}</Link>
        <h1 className="text-3xl font-extrabold md:text-4xl">{a.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-2"><TypeBadge type={a.submission_type} />{a.status === 'CLOSED' && <span className="chip bg-white/90 text-slate-800"><Icon n="lock" s={12} />Closed</span>}{children}</div>
        <p className="mt-3 text-sm text-white/80">Deadline: <b className="text-white">{fmtDate(a.due_date)}</b></p>
      </div>
    </header>
  );
}

/* ================= STUDENT ================= */
function StudentView({ d, reload }) {
  const { user } = useAuth();
  const push = useToast();
  const { assignment: a, submission: sub, group, status } = d;
  const [modal, setModal] = useState(0);        // 0 closed, 1 ask, 2 confirm
  const [busy, setBusy] = useState(false);
  const [burst, setBurst] = useState(0);
  const isGroup = a.submission_type === 'GROUP';
  const done = !!sub;
  const byMe = sub && sub.acknowledged_by_id === user.id;

  async function acknowledge() {
    setBusy(true);
    try { await api(`/assignments/${a.id}/acknowledge`, { method: 'POST', body: { confirm: true } }); setModal(0); setBurst(Date.now()); push(isGroup ? 'Acknowledged for your whole group' : 'Submission acknowledged'); await reload(); }
    catch (e) { push(e.message, 'err'); setModal(0); } finally { setBusy(false); }
  }
  const steps = [
    { t: 'Assigned', s: 'Posted by your professor', ok: true },
    { t: 'Upload to OneDrive', s: isGroup ? 'Your group uploads the work' : 'Upload your work', ok: done },
    { t: 'Acknowledge', s: isGroup ? 'Leader confirms for everyone' : 'You confirm submission', ok: done },
  ];

  return (
    <main className="page">
      <Hero a={a} back={`/courses/${a.course_id}`}><Badge status={status} /><Countdown due={a.due_date} hide={done} /></Hero>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card"><h2 className="mb-2 text-lg font-extrabold">About this assignment</h2><p className="whitespace-pre-line text-muted">{a.description || 'No description provided.'}</p></section>

          <section className="card">
            <h2 className="mb-5 text-lg font-extrabold">Your submission</h2>
            <ol className="mb-6 grid gap-3 sm:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.t} className="flex items-start gap-3">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold transition-colors duration-500 ${s.ok ? 'bg-ok text-white' : 'bg-line text-muted'}`}>{s.ok ? <Icon n="check" s={16} /> : i + 1}</span>
                  <span><b className="block text-sm">{s.t}</b><span className="text-xs text-muted">{s.s}</span></span>
                </li>
              ))}
            </ol>

            <div className="relative">
              <Confetti burst={burst} />
              {done ? (
                <div key={burst} className="pop flex flex-col items-center gap-2 rounded-2xl bg-ok/10 p-8 text-center">
                  <AnimatedCheck />
                  <h3 className="text-xl font-extrabold text-ok">{isGroup ? 'Your group has submitted' : 'Submission acknowledged'}</h3>
                  <p className="text-sm text-muted">{byMe ? 'You' : sub.acknowledged_by}{isGroup && !byMe ? ' (group leader)' : ''} confirmed on {fmtDate(sub.acknowledged_at)}{status === 'LATE' ? ' · after the deadline' : ''}</p>
                  {isGroup && <p className="text-xs font-bold text-ok">Visible to all {group?.members.length} members of {group?.name}</p>}
                </div>
              ) : (
                <div className="space-y-4">
                  <a href={a.onedrive_link} target="_blank" rel="noreferrer" className="btn-ghost w-full"><Icon n="link" s={16} />Open OneDrive submission folder</a>
                  {d.can_acknowledge
                    ? <button className="btn-primary w-full !py-3.5 text-base" onClick={() => setModal(1)}><Icon n="check" s={18} />Acknowledge submission</button>
                    : <div className="flex items-start gap-3 rounded-2xl bg-line/60 p-4 text-sm"><Icon n="lock" className="mt-0.5 shrink-0 text-muted" /><div><b>Acknowledgment is locked</b><p className="text-muted">{d.reason}</p>{isGroup && !group && <Link to={`/courses/${a.course_id}`} className="mt-2 inline-block font-bold text-brand underline">Go to my group</Link>}</div></div>}
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <div className="card flex items-center gap-5"><Ring value={done ? 100 : status === 'OVERDUE' ? 0 : 33} size={92} color={status === 'OVERDUE' ? 'rgb(var(--bad))' : 'rgb(var(--brand))'}><span className="font-display text-sm font-extrabold">{done ? 'Done' : status === 'OVERDUE' ? 'Late' : 'To do'}</span></Ring>
            <div><p className="font-display text-lg font-extrabold">{done ? 'All set' : 'Not submitted yet'}</p><p className="text-xs text-muted">{done ? 'Nothing else to do here.' : 'Upload, then acknowledge.'}</p></div></div>
          {isGroup && (
            <div className="card">
              <h3 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Icon n="users" s={18} />{group ? group.name : 'No group yet'}</h3>
              {!group ? <p className="text-sm text-muted">Create or join a group in this course to submit this assignment.</p> : (
                <ul className="space-y-3">{group.members.map((m) => (
                  <li key={m.id} className="flex items-center gap-3"><Avatar name={m.name} leader={m.is_leader} size={32} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{m.name}{m.id === user.id && ' (you)'}</p><p className="text-xs text-muted">{m.is_leader ? 'Leader' : 'Member'}</p></div><Badge status={done ? 'ACKNOWLEDGED' : 'PENDING'} /></li>
                ))}</ul>
              )}
            </div>
          )}
        </aside>
      </div>

      <Modal open={modal > 0} onClose={() => !busy && setModal(0)} title={modal === 1 ? 'Before you continue' : 'Final confirmation'}>
        {modal === 1 ? (
          <div className="space-y-5">
            <p className="text-muted">Have you uploaded your {isGroup ? "group's " : ''}work for <b className="text-ink">{a.title}</b> to the OneDrive folder?</p>
            <div className="flex gap-3"><button className="btn-primary flex-1" onClick={() => setModal(2)}>Yes, I have submitted</button><button className="btn-ghost" onClick={() => setModal(0)}>Not yet</button></div>
          </div>
        ) : (
          <div className="space-y-5">
            <p className="text-muted">{isGroup ? <>You are the leader, so this acknowledges the submission for <b className="text-ink">all {group?.members.length} members of {group?.name}</b>.</> : <>This tells your professor <b className="text-ink">you</b> have submitted.</>} It cannot be undone.</p>
            <div className="flex gap-3"><button className="btn-primary flex-1" disabled={busy} onClick={acknowledge}>{busy ? <><Spinner />Saving…</> : 'Confirm acknowledgment'}</button><button className="btn-ghost" disabled={busy} onClick={() => setModal(1)}>Back</button></div>
          </div>
        )}
      </Modal>
    </main>
  );
}

/* ================= PROFESSOR ================= */
const FILTERS = [['ALL', 'All'], ['ACKNOWLEDGED', 'Acknowledged'], ['LATE', 'Late'], ['PENDING', 'Pending'], ['OVERDUE', 'Overdue'], ['NO_GROUP', 'No group']];

function ProfView({ d, reload }) {
  const push = useToast();
  const a = d.assignment;
  const [filter, setFilter] = useState('ALL');
  const [q, setQ] = useState('');
  const [sub, setSub] = useState(null);

  useEffect(() => {
    let live = true; setSub(null);
    api(`/assignments/${a.id}/submissions?status=${filter}`).then((r) => live && setSub(r)).catch((e) => push(e.message, 'err'));
    return () => { live = false; };
  }, [a.id, filter, d.stats, push]);

  const rows = useMemo(() => (sub?.rows || []).filter((r) => `${r.name} ${r.email} ${r.group_name || ''}`.toLowerCase().includes(q.toLowerCase())), [sub, q]);
  const s = d.stats;
  const exportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [['Student', 'Email', 'Group', 'Leader', 'Status', 'Acknowledged at', 'Acknowledged by'], ...rows.map((r) => [r.name, r.email, r.group_name, r.is_leader ? 'Yes' : '', r.status, r.acknowledged_at ? new Date(r.acknowledged_at).toLocaleString() : '', r.acknowledged_by])].map((l) => l.map(esc).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `${a.title.replace(/\W+/g, '-')}-submissions.csv` }).click();
    URL.revokeObjectURL(url);
  };
  const toggle = async () => {
    try { await api(`/assignments/${a.id}`, { method: 'PUT', body: { ...a, status: a.status === 'OPEN' ? 'CLOSED' : 'OPEN' } }); push(a.status === 'OPEN' ? 'Assignment closed' : 'Assignment reopened'); reload(); }
    catch (e) { push(e.message, 'err'); }
  };

  return (
    <main className="page">
      <Hero a={a} back={`/courses/${a.course_id}`}><Countdown due={a.due_date} /></Hero>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[['Acknowledged', s.acknowledged, s.expected, 'rgb(var(--ok))'], ['Still pending', Math.max(s.expected - s.acknowledged, 0), s.expected, 'rgb(var(--brand))'], ['Acknowledged late', s.late, s.acknowledged || 1, 'rgb(var(--sun))']].map(([l, v, t, c]) => (
          <div key={l} className="card flex items-center gap-4"><Ring value={pct(v, t)} size={72} stroke={9} color={c} /><div><p className="font-display text-2xl font-extrabold">{v}<span className="text-base text-muted"> / {l === 'Acknowledged late' ? s.acknowledged : s.expected}</span></p><p className="text-xs font-bold uppercase tracking-wide text-muted">{l}{a.submission_type === 'GROUP' && l !== 'Acknowledged late' ? ' (groups)' : ''}</p></div></div>
        ))}
      </div>

      <section className="card !p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
            {FILTERS.filter(([k]) => k === 'ALL' || sub?.counts?.[k]).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={`chip !px-3.5 !py-1.5 text-sm transition ${filter === k ? 'bg-brand text-white dark:text-[#06202a]' : 'bg-line text-muted hover:text-ink'}`}>{l}{sub?.counts?.[k] !== undefined && <span className="opacity-70">{sub.counts[k]}</span>}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <div className="relative"><Icon n="search" s={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input !w-44 !pl-9" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" /></div>
            <button className="btn-ghost" onClick={exportCsv} disabled={!rows.length}><Icon n="dl" s={16} />CSV</button>
            <button className="btn-ghost" onClick={toggle}><Icon n="lock" s={16} />{a.status === 'OPEN' ? 'Close' : 'Reopen'}</button>
          </div>
        </div>
        {!sub ? <div className="p-5"><Skeleton className="h-40" /></div> : !rows.length ? <div className="p-5"><Empty title="Nothing here" text="No students match this filter." /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-bg text-xs uppercase tracking-wide text-muted"><tr><th className="p-4">Student</th><th className="p-4">Group</th><th className="p-4">Status</th><th className="hidden p-4 md:table-cell">Acknowledged</th></tr></thead>
              <tbody className="divide-y divide-line">{rows.map((r) => (
                <tr key={r.id} className="transition hover:bg-bg">
                  <td className="p-4"><span className="flex items-center gap-3"><Avatar name={r.name} size={32} leader={r.is_leader} /><span><b className="block">{r.name}</b><span className="text-xs text-muted">{r.email}</span></span></span></td>
                  <td className="p-4">{r.group_name ? <span className="chip bg-violet/15 text-violet">{r.group_name}</span> : <span className="text-muted">—</span>}</td>
                  <td className="p-4"><Badge status={r.status} /></td>
                  <td className="hidden p-4 text-muted md:table-cell">{r.acknowledged_at ? <>{fmtDate(r.acknowledged_at)}<br /><span className="text-xs">by {r.acknowledged_by}</span></> : '—'}</td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
      </section>
      {a.submission_type === 'GROUP' && <p className="mt-3 text-xs text-muted">Group assignment: each student shows their group’s status, because only the group leader acknowledges.</p>}
    </main>
  );
}

export default function Assignment() {
  const { id } = useParams();
  const { user } = useAuth();
  const push = useToast();
  const [d, setD] = useState(null);
  const [missing, setMissing] = useState(false);
  const load = useCallback(async () => {
    try { setD(await api(`/assignments/${id}`)); } catch (e) { if (e.status === 404) setMissing(true); else push(e.message, 'err'); }
  }, [id, push]);
  useEffect(() => { load(); }, [load]);
  if (missing) return <main className="page"><Empty title="Assignment not found" text="It may have been removed, or it belongs to a course you are not part of."><Link to="/" className="btn-primary">Back to dashboard</Link></Empty></main>;
  if (!d) return <main className="page space-y-5"><Skeleton className="h-44" /><Skeleton className="h-64" /></main>;
  return user.role === 'PROFESSOR' ? <ProfView d={d} reload={load} /> : <StudentView d={d} reload={load} />;
}
