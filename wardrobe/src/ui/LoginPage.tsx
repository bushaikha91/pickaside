import { useState } from 'react';
import { platform } from '../platform';
import { setGuest } from '../store';
import { useT } from './i18n';
import { LangSwitch } from './LangSwitch';
import type { AuthResult } from '../platform/ports';

export function LoginPage() {
  const { t } = useT(); const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const r: AuthResult = mode === 'in' ? await platform.backend.auth.signIn(email, password) : await platform.backend.auth.signUp(email, password, username);
      if (!r.ok) setErr(t('err.' + r.error));
    } catch { setErr(t('err.network')); } finally { setBusy(false); }
  };
  return <main className="login">
    <div className="login-card card">
      <h1>{t('appName')}</h1><p className="muted">{t('loginSub')}</p>
      <div className="seg" role="group" aria-label={t('loginTitle')}>{(['in', 'up'] as const).map(m => <button key={m} type="button" aria-pressed={mode === m} className={'chip ' + (mode === m ? 'on' : '')} onClick={() => { setMode(m); setErr(null); }}>{t(m === 'in' ? 'signIn' : 'signUp')}</button>)}</div>
      <form onSubmit={submit} noValidate>
        {mode === 'up' && <label className="f"><span>{t('username')}</span><input type="text" autoComplete="username" dir="ltr" autoCapitalize="none" maxLength={20} value={username} onChange={e => setUsername(e.target.value)} /><small className="muted">{t('usernameHint')}</small></label>}
        <label className="f"><span>{t('email')}</span><input type="email" autoComplete="email" dir="ltr" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="f"><span>{t('password')}</span><input type="password" dir="ltr" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} /></label>
        {err && <p className="form-err" role="alert">{err}</p>}
        <button className="btn block" type="submit" disabled={busy || !email || !password || (mode === 'up' && !username)}>{busy ? t('working') : t(mode === 'in' ? 'signIn' : 'signUp')}</button></form>
      <hr /><button className="btn line block" onClick={() => void setGuest(true)}>{t('continueGuest')}</button><p className="muted" style={{ textAlign: 'center', marginBottom: 0 }}>{t('guestNote')}</p>
    </div>
    <div style={{ display: 'grid', placeItems: 'center', marginTop: 'var(--sp-4)' }}><LangSwitch /></div>
  </main>;
}
