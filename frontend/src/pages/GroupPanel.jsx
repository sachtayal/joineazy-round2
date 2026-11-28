import { useState } from 'react';
import { api } from '../api.js';
import { useAuth, useToast } from '../context.jsx';
import { Avatar, Icon, Spinner } from '../ui.jsx';

export default function GroupPanel({ courseId, group, people, reload }) {
  const { user } = useAuth();
  const push = useToast();
  const [name, setName] = useState('');
  const [ident, setIdent] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (fn, ok) => {
    setBusy(true);
    try { await fn(); if (ok) push(ok); await reload(); } catch (e) { push(e.message, 'err'); } finally { setBusy(false); }
  };
  const create = (e) => { e.preventDefault(); run(() => api(`/groups/course/${courseId}`, { method: 'POST', body: { name } }), 'Group created. You are the leader.'); };
  const add = (identifier) => run(() => api(`/groups/${group.id}/members`, { method: 'POST', body: { identifier } }).then(() => setIdent('')), 'Member added');

  if (!group) return (
    <div className="card mx-auto max-w-lg space-y-4 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-violet/15 text-violet"><Icon n="users" s={28} /></span>
      <h3 className="text-xl font-extrabold">Start a group for this course</h3>
      <p className="text-sm text-muted">You will become the group leader. Only the leader can acknowledge group submissions, and everyone in the group sees the result.</p>
      <form onSubmit={create} className="flex gap-2"><input className="input" placeholder="Group name" value={name} onChange={(e) => setName(e.target.value)} required aria-label="Group name" /><button className="btn-primary" disabled={busy}>{busy ? <Spinner /> : 'Create'}</button></form>
    </div>
  );
  const isLeader = group.leader_id === user.id;
  const free = people.filter((p) => !p.group_id && p.id !== user.id);
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <div><h3 className="text-xl font-extrabold">{group.name}</h3><p className="text-sm text-muted">{group.members.length} member{group.members.length > 1 ? 's' : ''}</p></div>
          <button className="btn-danger !py-2" disabled={busy} onClick={() => confirm(isLeader && group.members.length > 1 ? 'Leave the group? Leadership passes to the next member.' : 'Leave this group?') && run(() => api(`/groups/${group.id}/members/${user.id}`, { method: 'DELETE' }), 'You left the group')}>Leave</button>
        </div>
        <ul className="divide-y divide-line">
          {group.members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <Avatar name={m.name} leader={m.is_leader} />
              <div className="min-w-0 flex-1"><p className="truncate font-bold">{m.name}{m.id === user.id && <span className="ml-1 text-xs font-medium text-muted">(you)</span>}</p><p className="truncate text-xs text-muted">{m.email} · ID {m.id}</p></div>
              {m.is_leader && <span className="chip bg-sun/25 text-[#8a5d00] dark:text-sun"><Icon n="crown" s={12} />Leader</span>}
              {isLeader && !m.is_leader && (
                <div className="flex gap-1.5">
                  <button className="btn-ghost !px-2.5 !py-1.5 text-xs" disabled={busy} onClick={() => confirm(`Make ${m.name} the leader?`) && run(() => api(`/groups/${group.id}/leader`, { method: 'POST', body: { userId: m.id } }), 'Leadership transferred')}>Make leader</button>
                  <button className="btn-danger !px-2.5 !py-1.5 text-xs" disabled={busy} onClick={() => run(() => api(`/groups/${group.id}/members/${m.id}`, { method: 'DELETE' }), 'Member removed')}>Remove</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="card space-y-4">
        <h3 className="text-lg font-extrabold">Add members</h3>
        {!isLeader ? <p className="text-sm text-muted">Only the group leader can add or remove members.</p> : (
          <>
            <form onSubmit={(e) => { e.preventDefault(); add(ident); }} className="flex gap-2"><input className="input" placeholder="Student email or ID" value={ident} onChange={(e) => setIdent(e.target.value)} aria-label="Student email or ID" required /><button className="btn-primary" disabled={busy}><Icon n="plus" s={16} /></button></form>
            <div>
              <p className="label">Classmates without a group</p>
              {!free.length ? <p className="text-sm text-muted">Everyone is in a group.</p> : (
                <ul className="space-y-1.5">{free.map((p) => (
                  <li key={p.id} className="flex items-center gap-2 rounded-xl bg-bg p-2"><Avatar name={p.name} size={28} /><span className="flex-1 truncate text-sm font-medium">{p.name}</span><button className="btn-ghost !px-2.5 !py-1 text-xs" disabled={busy} onClick={() => add(String(p.id))}>Add</button></li>
                ))}</ul>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
