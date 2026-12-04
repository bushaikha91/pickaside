import { useState } from 'react';
import { useData, openSheet, toast } from '../store';
import { setGender, withDemo } from '../core/reducers';
import { Icon, useS } from './common';
import { LangSwitch } from './LangSwitch';
import { useT } from './i18n';

/* يظهر فقط لمن لا يملك أي بيانات بعد. الإخفاء داخل الجلسة (لا تخزين خارج المنصة)،
   وبمجرد وجود قطعة أو لوك أو سجل أو رحلة لا يعود يظهر. */
let dismissed = false;
export function Welcome() {
  const { t } = useT(); const s = useS(); const set = useData(d => d.set); const [, bump] = useState(0);
  const empty = !s.items.length && !s.looks.length && !s.wears.length && !s.trips.length;
  if (dismissed || !empty) return null;
  const needGender = !s.avatar.gender;
  if (needGender) return <div className="welcome" role="dialog" aria-modal="true" aria-label={t('genderTitle')}><div className="inner">
    <div className="mark"><Icon n="studio" /></div><h1>{t('genderTitle')}</h1><p className="sub">{t('genderHint')}</p>
    <div className="btns">{(['male', 'female'] as const).map(g => <button key={g} className="btn" onClick={() => set(st => setGender(st, g))}>{t(g)}</button>)}<LangSwitch /></div></div></div>;
  const close = () => { dismissed = true; bump(n => n + 1); };
  const steps: [string, string, string][] = [['closet', 'w1.t', 'w1.d'], ['studio', 'w2.t', 'w2.d'], ['log', 'w3.t', 'w3.d']];
  return <div className="welcome" role="dialog" aria-modal="true" aria-label={t('welcomeLabel')}><div className="inner">
    <div className="mark"><Icon n="studio" /></div>
    <h1>{t('appName')}</h1><p className="sub">{t('welcomeSub')}</p>
    <ol>{steps.map(([i, a, b]) => <li key={i}><Icon n={i} /><div><b>{t(a)}</b><small>{t(b)}</small></div></li>)}</ol>
    <div className="btns">
      <button className="btn" onClick={() => { close(); openSheet({ k: 'item' }); }}>{t('addFirst')}</button>
      <button className="btn line" onClick={() => { set(withDemo); toast(t('demoAdded')); close(); }}>{t('tryDemo')}</button>
      <button className="link-btn" style={{ alignSelf: 'center' }} onClick={close}>{t('later')}</button>
      <LangSwitch /></div></div></div>;
}
