import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth, useToast } from '../context.jsx';
import { Icon, Logo, Spinner, ThemeToggle } from '../ui.jsx';

const rules = {
  name: (v) => (v.trim().length < 2 ? 'Enter your full name' : ''),
  email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter a valid email address'),
  password: (v) => (v.length < 8 ? 'Use at least 8 characters' : ''),
  adminCode: (v) => (v.trim() ? '' : 'Enter the professor access code'),
};
const strength = (p) => [p.length >= 8, /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;

function Hero() {
  return (
    <section className="relative hidden overflow-hidden bg-[#071a26] p-10 text-white lg:flex lg:flex-col lg:justify-between">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><radialGradient id="hg" cx=".8" cy=".1" r=".9"><stop offset="0" stopColor="#0B6E8A" stopOpacity=".8" /><stop offset="1" stopColor="#071a26" stopOpacity="0" /></radialGradient></defs>
        <rect width="600" height="800" fill="url(#hg)" />
        <circle cx="500" cy="120" r="140" fill="#7C5CFF" opacity=".18" /><circle cx="60" cy="700" r="180" fill="#FF6B4A" opacity=".14" />
      </svg>
      <Logo light />
      <div className="relative">
        <div className="floaty mx-auto mb-10 w-72 rounded-3xl bg-white/95 p-5 text-ink shadow-2xl">
          <div className="mb-4 flex items-center justify-between"><b className="font-display text-sm">Team Quasar</b><span className="chip bg-ok/15 text-ok"><Icon n="check" s={12} />Acknowledged</span></div>
          {['ER Diagram', 'Library System', 'Query Lab'].map((t, i) => (
            <div key={t} className="mb-2.5 flex items-center gap-3 text-sm"><span className={`grid h-5 w-5 place-items-center rounded-full ${i < 2 ? 'bg-ok text-white' : 'bg-slate-200'}`}>{i < 2 && <Icon n="check" s={12} />}</span>{t}</div>
          ))}
          <div className="mt-4 h-2 rounded-full bg-slate-200"><div className="h-2 w-2/3 rounded-full bg-[#0B6E8A]" /></div>
        </div>
        <h1 className="max-w-md text-4xl font-extrabold leading-tight">Every course. Every group. One honest status.</h1>
        <p className="mt-4 max-w-md text-white/70">Upload to OneDrive, acknowledge once, and your whole team stays in sync. Professors see who is done in real time.</p>
      </div>
      <p className="relative text-sm text-white/50">Built for the Joineazy Round 2 assessment</p>
    </section>
  );
}

export default function Auth() {
  const { login } = useAuth();
  const push = useToast();
  const nav = useNavigate();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'STUDENT', adminCode: '' });
  const [touched, setTouched] = useState({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverErr, setServerErr] = useState('');
  const reg = mode === 'register';
  const fields = reg ? ['name', 'email', 'password', ...(f.role === 'PROFESSOR' ? ['adminCode'] : [])] : ['email', 'password'];
  const err = (k) => (k === 'password' && !reg ? (f.password ? '' : 'Enter your password') : rules[k](f[k]));
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setServerErr(''); };
  const blur = (k) => () => setTouched({ ...touched, [k]: true });
  const show1 = (k) => touched[k] && err(k);

  async function submit(e) {
    e.preventDefault();
    setTouched(Object.fromEntries(fields.map((k) => [k, true])));
    if (fields.some((k) => err(k))) return;
    setBusy(true); setServerErr('');
    try {
      const d = await api(reg ? '/auth/register' : '/auth/login', { method: 'POST', body: f });
      login(d.token, d.user);
      push(`Welcome${reg ? '' : ' back'}, ${d.user.name.split(' ')[0]}!`);
      nav(d.redirectTo, { replace: true });   // role-based redirect decided by the backend
    } catch (x) { setServerErr(x.message); } finally { setBusy(false); }
  }
  const demo = (email, password) => { setMode('login'); setF({ ...f, email, password }); setTouched({}); setServerErr(''); };
  const s = strength(f.password);

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <Hero />
      <section className="relative flex items-center justify-center p-6">
        <div className="absolute right-4 top-4"><ThemeToggle /></div>
        <form onSubmit={submit} noValidate className="page w-full max-w-sm !p-0">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h2 className="text-3xl font-extrabold">{reg ? 'Create your account' : 'Welcome back'}</h2>
          <p className="mb-6 mt-1 text-sm text-muted">{reg ? 'Join your courses in under a minute.' : 'Log in to see your courses and deadlines.'}</p>

          {reg && (
            <div className="mb-5 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Role">
              {[['STUDENT', 'Student', 'cap'], ['PROFESSOR', 'Professor', 'book']].map(([r, l, ic]) => (
                <button type="button" key={r} role="radio" aria-checked={f.role === r} onClick={() => setF({ ...f, role: r })}
                  className={`flex flex-col items-center gap-1 rounded-2xl p-3 text-sm font-bold ring-2 transition ${f.role === r ? 'bg-brand/10 text-brand ring-brand' : 'bg-surface text-muted ring-line hover:ring-brand/40'}`}>
                  <Icon n={ic} s={22} />{l}
                </button>
              ))}
            </div>
          )}

          <div className="space-y-4">
            {reg && <div><label className="label" htmlFor="name">Full name</label><input id="name" className={`input ${show1('name') ? 'input-err' : ''}`} value={f.name} onChange={set('name')} onBlur={blur('name')} autoComplete="name" />{show1('name') && <p className="mt-1 text-xs font-medium text-bad">{err('name')}</p>}</div>}
            <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className={`input ${show1('email') ? 'input-err' : ''}`} value={f.email} onChange={set('email')} onBlur={blur('email')} autoComplete="email" />{show1('email') && <p className="mt-1 text-xs font-medium text-bad">{err('email')}</p>}</div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <div className="relative">
                <input id="password" type={show ? 'text' : 'password'} className={`input pr-11 ${show1('password') ? 'input-err' : ''}`} value={f.password} onChange={set('password')} onBlur={blur('password')} autoComplete={reg ? 'new-password' : 'current-password'} />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}><Icon n="eye" s={18} /></button>
              </div>
              {show1('password') && <p className="mt-1 text-xs font-medium text-bad">{err('password')}</p>}
              {reg && f.password && (
                <div className="mt-2 flex items-center gap-2" aria-label="Password strength">
                  {[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < s ? ['bg-bad', 'bg-coral', 'bg-sun', 'bg-ok'][s - 1] : 'bg-line'}`} />)}
                  <span className="w-12 text-right text-xs font-bold text-muted">{['', 'Weak', 'Fair', 'Good', 'Strong'][s]}</span>
                </div>
              )}
            </div>
            {reg && f.role === 'PROFESSOR' && <div><label className="label" htmlFor="code">Professor access code</label><input id="code" className={`input ${show1('adminCode') ? 'input-err' : ''}`} value={f.adminCode} onChange={set('adminCode')} onBlur={blur('adminCode')} />{show1('adminCode') && <p className="mt-1 text-xs font-medium text-bad">{err('adminCode')}</p>}</div>}
          </div>

          {serverErr && <p role="alert" className="pop mt-4 flex items-start gap-2 rounded-xl bg-bad/10 px-3 py-2.5 text-sm font-medium text-bad"><Icon n="x" s={16} className="mt-0.5 shrink-0" />{serverErr}</p>}
          <button className="btn-primary mt-6 w-full" disabled={busy}>{busy ? <><Spinner />{reg ? 'Creating account…' : 'Logging in…'}</> : reg ? 'Create account' : 'Log in'}</button>
          <p className="mt-4 text-center text-sm text-muted">
            {reg ? 'Already have an account?' : 'New to Joineazy?'}{' '}
            <button type="button" className="font-bold text-brand underline" onClick={() => { setMode(reg ? 'login' : 'register'); setServerErr(''); setTouched({}); }}>{reg ? 'Log in' : 'Create an account'}</button>
          </p>
          {!reg && (
            <div className="mt-8 rounded-2xl bg-surface p-4 ring-1 ring-line">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Try a demo account</p>
              <div className="flex gap-2">
                <button type="button" className="btn-ghost flex-1 !py-2" onClick={() => demo('aarav@student.test', 'Student@123')}>Student</button>
                <button type="button" className="btn-ghost flex-1 !py-2" onClick={() => demo('prof@joineazy.test', 'Admin@123')}>Professor</button>
              </div>
            </div>
          )}
        </form>
      </section>
    </main>
  );
}
