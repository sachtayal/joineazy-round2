import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../context.jsx';
import { Icon, Modal, Spinner } from '../ui.jsx';

const toLocal = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const blank = { title: '', description: '', due_date: '', onedrive_link: '', submission_type: 'INDIVIDUAL', status: 'OPEN' };

export default function AssignmentForm({ open, onClose, courseId, editing, onSaved }) {
  const push = useToast();
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { if (open) { setErr(''); setF(editing ? { ...editing, due_date: toLocal(editing.due_date) } : blank); } }, [open, editing]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const body = { ...f, due_date: new Date(f.due_date).toISOString() };
      await api(editing ? `/assignments/${editing.id}` : `/assignments/course/${courseId}`, { method: editing ? 'PUT' : 'POST', body });
      push(editing ? 'Assignment updated' : 'Assignment published'); onSaved(); onClose();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit assignment' : 'New assignment'} wide>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label" htmlFor="at">Title</label><input id="at" className="input" value={f.title} onChange={set('title')} required /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="ad">Description</label><textarea id="ad" rows={3} className="input" value={f.description} onChange={set('description')} /></div>
        <div><label className="label" htmlFor="due">Deadline</label><input id="due" type="datetime-local" className="input" value={f.due_date} onChange={set('due_date')} required /></div>
        <div><label className="label" htmlFor="od">OneDrive link</label><input id="od" type="url" placeholder="https://" className="input" value={f.onedrive_link} onChange={set('onedrive_link')} required /></div>
        <fieldset className="sm:col-span-2"><legend className="label">Submission type</legend>
          <div className="grid grid-cols-2 gap-3">
            {[['INDIVIDUAL', 'Individual', 'Every student acknowledges their own work', 'user'], ['GROUP', 'Group', 'Only the group leader acknowledges for everyone', 'users']].map(([v, l, d, ic]) => (
              <button type="button" key={v} onClick={() => setF({ ...f, submission_type: v })} aria-pressed={f.submission_type === v}
                className={`rounded-2xl p-3 text-left ring-2 transition ${f.submission_type === v ? 'bg-brand/10 ring-brand' : 'bg-surface ring-line hover:ring-brand/40'}`}>
                <span className="flex items-center gap-2 font-bold"><Icon n={ic} s={16} />{l}</span><span className="mt-1 block text-xs text-muted">{d}</span>
              </button>
            ))}
          </div>
        </fieldset>
        {editing && <div><label className="label" htmlFor="st">Status</label><select id="st" className="input" value={f.status} onChange={set('status')}><option value="OPEN">Open</option><option value="CLOSED">Closed (no new acknowledgments)</option></select></div>}
        {err && <p role="alert" className="text-sm font-medium text-bad sm:col-span-2">{err}</p>}
        <div className="flex gap-3 sm:col-span-2"><button className="btn-primary" disabled={busy}>{busy ? <><Spinner />Saving…</> : editing ? 'Save changes' : 'Publish assignment'}</button><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}
