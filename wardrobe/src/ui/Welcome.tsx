import { useState } from 'react';
import { useData, openSheet, toast } from '../store';
import { demoItems, } from '../core/reducers';
import { Icon, useS } from './common';

/* يظهر فقط لمن لا يملك أي بيانات بعد. الإخفاء داخل الجلسة (لا تخزين خارج المنصة)،
   وبمجرد وجود قطعة أو لوك أو سجل أو رحلة لا يعود يظهر. */
let dismissed = false;
const STEPS: [string, string, string][] = [
  ['closet', 'أضف قطعك', 'صوّرها أو ارفعها، ونحسّن الصورة تلقائياً'],
  ['studio', 'ركّب لوكك', 'جرّب القطع على المودل واحفظ ما يعجبك'],
  ['log', 'سجّل لبسك', 'تابع ما لبسته وما نسيته في الخزانة']
];
export function Welcome() {
  const s = useS(); const set = useData(d => d.set); const [, bump] = useState(0);
  const empty = !s.items.length && !s.looks.length && !s.wears.length && !s.trips.length;
  if (dismissed || !empty) return null;
  const close = () => { dismissed = true; bump(n => n + 1); };
  return <div className="welcome" role="dialog" aria-modal="true" aria-label="مرحباً بك في خزانتي"><div className="inner">
    <div className="mark"><Icon n="studio" /></div>
    <h1>خزانتي</h1><p className="sub">خزانة ملابسك، مرتّبة وهادئة.</p>
    <ol>{STEPS.map(([i, t, d]) => <li key={i}><Icon n={i} /><div><b>{t}</b><small>{d}</small></div></li>)}</ol>
    <div className="btns">
      <button className="btn" onClick={() => { close(); openSheet({ k: 'item' }); }}>إضافة أول قطعة</button>
      <button className="btn line" onClick={() => { set(st => ({ ...st, items: [...st.items, ...demoItems()] })); toast('تمت إضافة بيانات تجريبية'); close(); }}>تجربة ببيانات تجريبية</button>
      <button className="link-btn" style={{ alignSelf: 'center' }} onClick={close}>لاحقاً</button></div></div></div>;
}
