import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';
import { Icon } from './ui.jsx';

const AuthCtx = createContext(null);
const ToastCtx = createContext(() => {});
export const useAuth = () => useContext(AuthCtx);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((msg, type = 'ok') => {
    const id = Math.random();
    setItems((x) => [...x, { id, msg, type }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`pop flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${t.type === 'err' ? 'bg-bad' : 'bg-ink dark:bg-surface dark:ring-1 dark:ring-line'}`}>
            <Icon n={t.type === 'err' ? 'x' : 'check'} s={16} className={`mt-0.5 shrink-0 ${t.type === 'err' ? '' : 'text-ok'}`} />
            <span className="dark:text-ink">{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem('token')) { setReady(true); return; }
    api('/auth/me').then((d) => setUser(d.user)).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
  }, []);
  const login = (token, u) => { localStorage.setItem('token', token); setUser(u); };
  const logout = () => { localStorage.removeItem('token'); setUser(null); };
  return <AuthCtx.Provider value={{ user, ready, login, logout }}>{children}</AuthCtx.Provider>;
}
