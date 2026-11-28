import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

/* ---------- helpers ---------- */
export const fmtDate = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
export const initials = (n = '') => n.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

const P = {
  check: 'M5 13l4 4L19 7', clock: 'M12 6v6l4 2M12 21a9 9 0 100-18 9 9 0 000 18z',
  crown: 'M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z', users: 'M16 11a3 3 0 100-6 3 3 0 000 6zM8 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5',
  book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5zM4 19a2 2 0 012-2h13', link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  plus: 'M12 5v14M5 12h14', search: 'M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z',
  sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  moon: 'M21 13A9 9 0 1111 3a7 7 0 0010 10z', out: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
  dl: 'M12 3v12m0 0l-4-4m4 4l4-4M4 21h16', edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z',
  copy: 'M9 9h11v11H9zM5 15V5h10', x: 'M6 6l12 12M18 6L6 18', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 100-6 3 3 0 000 6z', cap: 'M2 9l10-5 10 5-10 5L2 9zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', arrow: 'M5 12h14M13 6l6 6-6 6', back: 'M19 12H5M11 6l-6 6 6 6',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
};
export const Icon = ({ n, s = 18, className = '' }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={P[n]} /></svg>
);

/* ---------- status ---------- */
export const STATUS = {
  ACKNOWLEDGED: { label: 'Acknowledged', cls: 'bg-ok/15 text-ok' },
  LATE: { label: 'Acknowledged late', cls: 'bg-sun/25 text-[#8a5d00] dark:text-sun' },
  PENDING: { label: 'Pending', cls: 'bg-brand/15 text-brand' },
  OVERDUE: { label: 'Overdue', cls: 'bg-bad/15 text-bad' },
  NO_GROUP: { label: 'No group yet', cls: 'bg-muted/20 text-muted' },
};
export const Badge = ({ status, children }) => (
  <span className={`chip ${STATUS[status]?.cls || 'bg-line text-muted'}`}>
    {(status === 'ACKNOWLEDGED' || status === 'LATE') && <Icon n="check" s={12} />}{children || STATUS[status]?.label}
  </span>
);
export const TypeBadge = ({ type }) => (
  <span className={`chip ${type === 'GROUP' ? 'bg-violet/15 text-violet' : 'bg-coral/15 text-coral'}`}>
    <Icon n={type === 'GROUP' ? 'users' : 'user'} s={12} />{type === 'GROUP' ? 'Group' : 'Individual'}
  </span>
);

/* ---------- time ---------- */
export function useNow(ms = 30000) {
  const [n, setN] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setN(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return n;
}
export function timeLeft(due, now) {
  const diff = new Date(due) - now, abs = Math.abs(diff);
  const d = Math.floor(abs / 864e5), h = Math.floor((abs % 864e5) / 36e5), m = Math.floor((abs % 36e5) / 6e4);
  const t = d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
  return { late: diff < 0, urgent: diff > 0 && diff < 864e5 * 2, text: diff < 0 ? `${t} overdue` : `${t} left` };
}
export function Countdown({ due, hide }) {
  const now = useNow();
  if (hide) return null;
  const t = timeLeft(due, now);
  return (
    <span className={`chip ${t.late ? 'bg-bad/15 text-bad' : t.urgent ? 'bg-sun/25 text-[#8a5d00] dark:text-sun' : 'bg-line text-muted'}`}>
      <Icon n="clock" s={12} />{t.text}
    </span>
  );
}

/* ---------- progress ---------- */
export function Ring({ value = 0, size = 84, stroke = 9, color = 'rgb(var(--brand))', children }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const [v, setV] = useState(0);
  useEffect(() => { const t = setTimeout(() => setV(value), 80); return () => clearTimeout(t); }, [value]);
  return (
    <div className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`${value}%`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--line))" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={value >= 100 ? 'rgb(var(--ok))' : color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * Math.min(v, 100)) / 100} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.22,1,.36,1)' }} />
      </svg>
      <div className="absolute text-center leading-tight">{children ?? <span className="font-display text-lg font-extrabold">{Math.round(value)}%</span>}</div>
    </div>
  );
}
export function Progress({ done, total, label, thin }) {
  const p = pct(done, total), [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW(p), 80); return () => clearTimeout(t); }, [p]);
  return (
    <div>
      {label !== undefined && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
          <span>{label}</span>
          <span className="flex items-center gap-1 text-muted">{done}/{total}{p === 100 && total > 0 && <Icon n="check" s={13} className="text-ok" />}</span>
        </div>
      )}
      <div className={`overflow-hidden rounded-full bg-line ${thin ? 'h-1.5' : 'h-2.5'}`} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-[width] duration-1000 ease-out ${p === 100 ? 'bg-ok' : 'bg-brand'} ${p > 0 && p < 100 ? 'stripe-bar' : ''}`} style={{ width: `${w}%` }} />
      </div>
    </div>
  );
}
export function useCountUp(target, ms = 800) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf, start;
    const tick = (t) => { start ??= t; const k = Math.min((t - start) / ms, 1); setV(Math.round(target * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}
const TONES = { brand: 'bg-brand/15 text-brand', violet: 'bg-violet/15 text-violet', coral: 'bg-coral/15 text-coral', ok: 'bg-ok/15 text-ok', sun: 'bg-sun/25 text-[#8a5d00] dark:text-sun', bad: 'bg-bad/15 text-bad' };
export function StatTile({ label, value, icon, tone = 'brand', suffix = '' }) {
  const v = useCountUp(value || 0);
  return (
    <div className="card flex items-center gap-4">
      <span className={`grid h-11 w-11 place-items-center rounded-xl ${TONES[tone]}`}><Icon n={icon} s={22} /></span>
      <div><p className="font-display text-3xl font-extrabold leading-none">{v}{suffix}</p><p className="mt-1 text-xs font-bold uppercase tracking-wide text-muted">{label}</p></div>
    </div>
  );
}

/* ---------- graphics ---------- */
export function CoursePattern({ color = '#0B6E8A', id = 0, className = '' }) {
  const k = id % 3, gid = `cp${id}`;
  return (
    <svg className={className} viewBox="0 0 400 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset="1" stopColor="#000" stopOpacity=".4" /></linearGradient></defs>
      <rect width="400" height="140" fill={color} /><rect width="400" height="140" fill={`url(#${gid})`} />
      {k === 0 && [...Array(7)].map((_, i) => <circle key={i} cx={40 + i * 60} cy={i % 2 ? 40 : 100} r={22 + (i % 3) * 10} fill="#fff" opacity={0.08 + (i % 3) * 0.04} />)}
      {k === 1 && [...Array(14)].map((_, i) => <path key={i} d={`M${-40 + i * 40} 150L${60 + i * 40} -10`} stroke="#fff" strokeOpacity=".13" strokeWidth="10" />)}
      {k === 2 && [0, 1, 2].map((i) => <path key={i} d={`M0 ${70 + i * 22} Q 100 ${40 + i * 22} 200 ${70 + i * 22} T 400 ${70 + i * 22} V140 H0Z`} fill="#fff" opacity={0.07 + i * 0.04} />)}
    </svg>
  );
}
export const Logo = ({ light }) => (
  <span className="inline-flex items-center gap-2 font-display text-xl font-extrabold">
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="rgb(var(--brand))" /><path d="M9 17l5 5 9-11" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
    <span className={light ? 'text-white' : ''}>Joineazy</span>
  </span>
);
export function Confetti({ burst }) {
  const parts = useMemo(() => (burst ? [...Array(36)].map((_, i) => ({
    x: (Math.random() - 0.5) * 460, y: -(60 + Math.random() * 220), r: Math.random() * 720 - 360,
    c: ['#10A37F', '#FFC145', '#FF6B4A', '#7C5CFF', '#38BDF8'][i % 5], d: Math.random() * 0.2,
  })) : []), [burst]);
  if (!burst) return null;
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
      {parts.map((p, i) => <span key={i} className="absolute h-2.5 w-1.5 rounded-sm" style={{ background: p.c, '--x': `${p.x}px`, '--y': `${p.y}px`, '--r': `${p.r}deg`, animation: `confetti 1.3s cubic-bezier(.2,.8,.3,1) ${p.d}s forwards` }} />)}
    </div>
  );
}
export const AnimatedCheck = ({ size = 72 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="27" stroke="rgb(var(--ok))" strokeWidth="5" className="draw-circle" />
    <path d="M19 33l9 9 18-20" stroke="rgb(var(--ok))" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="draw-check" />
  </svg>
);
export const Spinner = ({ s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" className="animate-spin" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" fill="none" /><path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" /></svg>
);
export const Skeleton = ({ className = '' }) => <div className={`skeleton rounded-2xl ${className}`} />;
export function Empty({ title, text, children }) {
  return (
    <div className="card grid place-items-center gap-3 py-12 text-center">
      <svg width="120" height="90" viewBox="0 0 120 90" fill="none" aria-hidden="true" className="floaty">
        <rect x="14" y="18" width="92" height="62" rx="12" fill="rgb(var(--brand) / .10)" stroke="rgb(var(--brand))" strokeWidth="2" />
        <rect x="26" y="32" width="40" height="6" rx="3" fill="rgb(var(--brand) / .5)" /><rect x="26" y="46" width="68" height="6" rx="3" fill="rgb(var(--line))" /><rect x="26" y="58" width="52" height="6" rx="3" fill="rgb(var(--line))" />
        <circle cx="98" cy="20" r="10" fill="rgb(var(--sun))" />
      </svg>
      <h3 className="text-lg font-extrabold">{title}</h3>
      <p className="max-w-sm text-sm text-muted">{text}</p>{children}
    </div>
  );
}
export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={title}>
      <div className={`pop relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-surface p-6 shadow-2xl ring-1 ring-line sm:rounded-3xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-line" aria-label="Close"><Icon n="x" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function ThemeToggle() {
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'));
  const toggle = () => {
    const d = !dark; setDark(d);
    document.documentElement.classList.toggle('dark', d);
    try { localStorage.setItem('theme', d ? 'dark' : 'light'); } catch { /* ignore */ }
  };
  return <button onClick={toggle} className="btn-ghost !px-2.5" aria-label="Toggle dark mode"><Icon n={dark ? 'sun' : 'moon'} /></button>;
}
export const Avatar = ({ name, size = 36, leader }) => (
  <span className="relative inline-grid shrink-0 place-items-center rounded-full bg-brand/15 font-display text-xs font-extrabold text-brand" style={{ width: size, height: size }}>
    {initials(name)}
    {leader && <span className="absolute -right-1 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-sun text-[#5c3d00]" title="Group leader"><Icon n="crown" s={10} /></span>}
  </span>
);

/* ---------- course card ---------- */
export function CourseCard({ c, prof }) {
  const done = prof ? c.acknowledged : c.done, total = prof ? c.expected : c.assignments;
  return (
    <Link to={`/courses/${c.id}`} className="group card overflow-hidden !p-0 transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-28 overflow-hidden">
        <CoursePattern color={c.color} id={c.id} className="absolute inset-0 h-full w-full transition duration-500 group-hover:scale-110" />
        <span className="absolute left-4 top-4 chip bg-white/90 text-[#0f172a]">{c.code}</span>
        {prof && <span className="absolute right-4 top-4 chip bg-black/35 text-white"><Icon n="users" s={12} />{c.students}</span>}
      </div>
      <div className="space-y-3 p-5">
        <div>
          <h3 className="text-lg font-extrabold leading-tight">{c.title}</h3>
          <p className="mt-0.5 text-sm text-muted">{prof ? `${c.assignments} assignment${c.assignments === 1 ? '' : 's'}` : c.professor_name}</p>
        </div>
        <Progress done={done} total={total} label={prof ? 'Acknowledged' : 'Your progress'} thin />
        <div className="flex items-center justify-between text-xs text-muted">
          {prof ? <span>Join code <b className="text-ink">{c.join_code}</b></span>
            : <span>{c.next_due ? <>Next due <b className="text-ink">{new Date(c.next_due).toLocaleDateString([], { day: 'numeric', month: 'short' })}</b></> : 'Nothing due soon'}</span>}
          <Icon n="arrow" s={16} className="text-brand transition group-hover:translate-x-1" />
        </div>
      </div>
    </Link>
  );
}
