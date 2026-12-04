import { useData, toast } from '../../store';
import { useS, Thumb, Empty } from '../common';
import { CATS } from '../../core/constants';
import { categoryTotals, idleItems, mostWorn, totalPieces, wardrobeValue, wearInfo } from '../../core/selectors';
import { migrate } from '../../core/migrate';
import { todayISO } from '../../core/dates';
import { platform } from '../../platform';
import type { Item } from '../../core/types';

const Row = ({ it, right }: { it: Item; right: React.ReactNode }) => <div className="li"><div className="th"><Thumb it={it} /></div><div className="grow"><b>{it.name}</b><small className="muted">{CATS[it.cat]}</small></div>{right}</div>;
export function Stats() {
  const s = useS(); const replace = useData(d => d.replace); const val = wardrobeValue(s);
  const idle = idleItems(s, todayISO()), top = mostWorn(s);
  const maxP = Math.max(1, ...(Object.keys(CATS) as (keyof typeof CATS)[]).map(k => categoryTotals(s, k).pieces));
  const all = s.items.map(item => ({ item, ...wearInfo(s, item.id) })).sort((a, b) => b.count - a.count);
  const exportData = async () => {
    const ids = [...s.items.map(i => i.imageId), ...s.wears.map(w => w.photoId)].filter((x): x is string => !!x);
    await platform.files.exportText(`khizanati-${todayISO()}.json`, JSON.stringify({ state: s, images: await platform.images.exportAll(ids) }));
  };
  const importData = async () => {
    const t = await platform.files.importText(); if (!t) return;
    try { const j = JSON.parse(t); await platform.images.importAll(j.images ?? {}); replace(migrate(j.state ?? j)); toast('تم الاستيراد'); } catch { toast('ملف غير صالح'); }
  };
  if (!s.items.length) return <><header className="top"><h1>الملخص</h1></header><main><Empty icon="stats" title="ما في أرقام بعد" action={<div className="row wrap" style={{ justifyContent: 'center' }}><button className="btn line" onClick={importData}>استيراد نسخة احتياطية</button></div>}>أضف قطعك وسجّل لبسك، وبتظهر هنا ملخصات هادئة عن خزانتك.</Empty></main></>;
  return <><header className="top"><h1>الملخص</h1></header><main>
    <div className="card"><div className="stat"><div><b>{totalPieces(s)}</b><small>إجمالي القطع</small></div><div><b>{s.wears.length}</b><small>أيام مسجّلة</small></div><div><b>{val ? Math.round(val) : '—'}</b><small>قيمة الخزانة</small></div></div></div>
    <div className="card"><h3>حسب التصنيف</h3>{(Object.keys(CATS) as (keyof typeof CATS)[]).map(k => { const t = categoryTotals(s, k); return <div className="li" key={k} style={{ display: 'block' }}><div className="row"><div className="grow"><b>{CATS[k]}</b></div><span className="pill">{t.kinds} صنف</span><span className="pill">{t.pieces} قطعة</span>{t.duplicated > 0 && <span className="pill warn">{t.duplicated} مكرر</span>}</div><div className="bar" aria-hidden="true"><i style={{ width: `${Math.round((t.pieces / maxP) * 100)}%` }} /></div></div>; })}</div>
    <div className="card"><h3>ما لبستها من زمان (٣٠ يوم+)</h3>{idle.length ? idle.map(r => <Row key={r.item.id} it={r.item} right={<span className={'pill ' + (r.days === null ? 'warn' : '')}>{r.days === null ? 'ما لبستها' : `قبل ${r.days} يوم`}</span>} />) : <p className="empty-inline">كل قطعك مستخدمة مؤخراً.</p>}</div>
    <div className="card"><h3>الأكثر لبساً</h3>{top.length ? top.map(r => <Row key={r.item.id} it={r.item} right={<span className="pill">{r.count} {r.count === 1 ? 'مرة' : 'مرات'}</span>} />) : <p className="empty-inline">سجّل لبسك اليومي لتظهر الإحصائيات.</p>}</div>
    <div className="card"><h3>كل القطع وعدد مرات لبسها</h3>{all.length ? all.map(r => <Row key={r.item.id} it={r.item} right={<span className="pill">{r.count}×</span>} />) : <p className="empty-inline">لا توجد قطع.</p>}</div>
    <div className="card"><h3>بياناتي</h3><div className="row wrap"><button className="btn sm line" onClick={exportData}>تصدير نسخة احتياطية</button><button className="btn sm line" onClick={importData}>استيراد</button></div></div>
  </main></>;
}
