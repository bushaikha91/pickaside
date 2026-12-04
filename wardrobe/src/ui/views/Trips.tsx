import { openSheet } from '../../store';
import { Icon, useS, Empty } from '../common';
import { tripSummary } from '../../core/selectors';
import { fmtShort } from '../../core/dates';

export function Trips() {
  const s = useS();
  return <><header className="top"><h1>الرحلات</h1><button className="icon-btn" aria-label="رحلة جديدة" onClick={() => openSheet({ k: 'trip' })}><Icon n="plus" /></button></header>
    <main>{s.trips.length ? s.trips.map(t => <button key={t.id} className="card" style={{ width: '100%', textAlign: 'start' }} onClick={() => openSheet({ k: 'tripView', id: t.id })}>
      <div className="row between"><b>{t.name}</b><span className="pill">{tripSummary(s, t).unique.length} قطعة</span></div>
      <div className="muted" style={{ marginTop: 4 }}>{t.start && fmtShort(t.start)}{t.end && ' ← ' + fmtShort(t.end)} · {t.lookIds.length} لوك</div></button>)
      : <Empty>خطط لرحلتك: اختر لوكات كل يوم، وبيطلع لك ملخص بالقطع اللي تحتاج تاخذها.<br /><button className="btn ghost" style={{ marginTop: 10 }} onClick={() => openSheet({ k: 'trip' })}>رحلة جديدة</button></Empty>}</main></>;
}
