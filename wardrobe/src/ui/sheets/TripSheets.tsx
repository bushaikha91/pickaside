import { useState } from 'react';
import { useData, closeSheet, openSheet, ask } from '../../store';
import { Avatar, Icon, Sheet, useS } from '../common';
import { TYPES } from '../../core/constants';
import { deleteTrip, newTrip, setPacked, tripAddLook, tripRemoveLookAt, upsertTrip } from '../../core/reducers';
import { selectionFromIds, tripSummary } from '../../core/selectors';
import { fmtLong } from '../fmt';

export function TripForm({ id }: { id?: string }) {
  const s = useS(); const set = useData(d => d.set);
  const [t, setT] = useState(() => s.trips.find(x => x.id === id) ?? newTrip());
  const save = () => { const x = { ...t, name: t.name.trim() || 'رحلة' }; set(st => upsertTrip(st, x)); openSheet({ k: 'tripView', id: x.id }); };
  return <Sheet><h2>{id ? 'تعديل الرحلة' : 'رحلة جديدة'}</h2>
    <label className="f"><span>اسم الرحلة / الوجهة</span><input type="text" value={t.name} placeholder="مثال: لندن" onChange={e => setT({ ...t, name: e.target.value })} /></label>
    <div className="row"><label className="f" style={{ flex: 1 }}><span>من</span><input type="date" value={t.start} onChange={e => setT({ ...t, start: e.target.value })} /></label>
      <label className="f" style={{ flex: 1 }}><span>إلى</span><input type="date" value={t.end} onChange={e => setT({ ...t, end: e.target.value })} /></label></div>
    <button className="btn block" onClick={save}>حفظ</button></Sheet>;
}
export function TripView({ id }: { id: string }) {
  const s = useS(); const set = useData(d => d.set); const t = s.trips.find(x => x.id === id); if (!t) return null;
  const sum = tripSummary(s, t);
  return <Sheet><div className="row between"><h2 style={{ margin: 0 }}>{t.name}</h2><button className="icon-btn" aria-label="تعديل" onClick={() => openSheet({ k: 'trip', id })}><Icon n="more" /></button></div>
    <div className="muted" style={{ margin: '-8px 0 var(--sp-4)' }}>{t.start && fmtLong(t.start)}{t.end && ' — ' + fmtLong(t.end)}</div>
    <div className="card"><h3>اللوكات ({t.lookIds.length})</h3><div className="thumbs">
      {t.lookIds.map((lid, ix) => { const l = s.looks.find(x => x.id === lid); return l ? <div key={ix} style={{ flex: 'none', textAlign: 'center' }}><div className="minilook" style={{ width: 64, height: 110 }}><Avatar sel={selectionFromIds(s, l.itemIds)} mini /></div><button className="link-btn" aria-label={`إزالة ${l.name}`} onClick={() => set(st => tripRemoveLookAt(st, id, ix))}><Icon n="close" />إزالة</button></div> : null; })}
       <button className="th" style={{ height: 110, width: 64 }} aria-label="إضافة لوك" onClick={() => openSheet({ k: 'tripPickLook', id })}><Icon n="plus" /></button></div>
      {!s.looks.length && <p className="empty-inline">احفظ لوكات من الاستوديو أولاً.</p>}</div>
    {sum.unique.length > 0 && <>
      <div className="card"><h3>ملخص الحقيبة</h3><div className="stat"><div><b>{sum.unique.length}</b><small>قطعة إجمالاً</small></div><div><b>{t.lookIds.length}</b><small>لوك</small></div><div><b>{sum.repeats.length}</b><small>قطع مكررة بين اللوكات</small></div></div>
        <div className="row wrap" style={{ marginTop: 'var(--sp-3)', gap: 'var(--sp-2)' }}>{Object.entries(sum.byType).map(([k, v]) => <span className="pill" key={k}>{TYPES[k as keyof typeof TYPES].split(' ')[0]} {v}</span>)}</div></div>
      <div className="card"><h3>قائمة التجهيز</h3>{sum.unique.map(i => { const k = `${id}:${i.id}`, on = !!s.packed[k]; return <label key={i.id} className={'check ' + (on ? 'done' : '')}><input type="checkbox" checked={on} onChange={e => set(st => setPacked(st, k, e.target.checked))} />
        <span>{i.name} <small className="muted">· {TYPES[i.type].split(' ')[0]}{sum.counts[i.id] > 1 ? ` · في ${sum.counts[i.id]} لوكات` : ''}</small></span></label>; })}</div></>}
    <div className="row"><button className="btn danger" onClick={async () => { if (await ask({ title: 'حذف الرحلة؟', confirm: 'حذف', danger: true })) { set(st => deleteTrip(st, id)); closeSheet(); } }}>حذف الرحلة</button><button className="btn line" style={{ flex: 1 }} onClick={closeSheet}>إغلاق</button></div></Sheet>;
}
export function TripPickLook({ id }: { id: string }) {
  const s = useS(); const set = useData(d => d.set);
  return <Sheet onClose={() => openSheet({ k: 'tripView', id })}><h2>أضف لوك للرحلة</h2>
    {!s.looks.length && <p className="empty-inline">احفظ لوكات من الاستوديو أولاً.</p>}
    <div className="thumbs wrap" style={{ gap: 12 }}>{s.looks.map(l => <button key={l.id} style={{ textAlign: 'center' }} onClick={() => { set(st => tripAddLook(st, id, l.id)); openSheet({ k: 'tripView', id }); }}>
      <div className="minilook" style={{ width: 72, height: 124 }}><Avatar sel={selectionFromIds(s, l.itemIds)} mini /></div><small className="muted">{l.name}</small></button>)}</div></Sheet>;
}
