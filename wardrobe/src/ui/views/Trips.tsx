import { openSheet } from '../../store';
import { Icon, useS, Empty } from '../common';
import { tripSummary } from '../../core/selectors';
import { fmtShort } from '../fmt';

export function Trips() {
  const s = useS(); const add = () => openSheet({ k: 'trip' });
  return <><header className="top"><h1>الرحلات</h1><button className="icon-btn" aria-label="رحلة جديدة" onClick={add}><Icon n="plus" /></button></header>
    <main>{s.trips.length ? s.trips.map(t => <button key={t.id} className="card" onClick={() => openSheet({ k: 'tripView', id: t.id })}>
      <div className="row between"><b style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 'var(--fs-20)' }}>{t.name}</b><span className="pill">{tripSummary(s, t).unique.length} قطعة</span></div>
      <div className="muted" style={{ marginTop: 'var(--sp-1)' }}>{t.start && fmtShort(t.start)}{t.end && ' ← ' + fmtShort(t.end)}{(t.start || t.end) && ' · '}{t.lookIds.length} لوك</div></button>)
      : <Empty icon="trips" title="ما عندك رحلات بعد" action={<button className="btn" onClick={add}>رحلة جديدة</button>}>اختر لوكات كل يوم، ويطلع لك ملخص بالقطع اللي تحتاج تاخذها.</Empty>}</main></>;
}
