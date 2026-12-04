import { useUI, ui, openSheet, ask } from '../../store';
import { useData } from '../../store';
import { Avatar, Icon, useS } from '../common';
import { selectionFromIds } from '../../core/selectors';
import { deleteWear } from '../../core/reducers';
import { fmtLong, toISO, todayISO } from '../../core/dates';
import { platform } from '../../platform';

const DN = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
export function Log() {
  const s = useS(); const { calMonth, calSel } = useUI(); const set = useData(d => d.set);
  const [y, m] = calMonth.split('-').map(Number); const first = new Date(y, m - 1, 1).getDay(), dim = new Date(y, m, 0).getDate();
  const has = new Set(s.wears.map(w => w.date)); const ws = s.wears.filter(w => w.date === calSel);
  const nav = (d: number) => { const n = new Date(y, m - 1 + d, 1); ui({ calMonth: toISO(n).slice(0, 7) }); };
  return <><header className="top"><h1>يومياتي</h1><button className="icon-btn" aria-label="سجل لبس" onClick={() => openSheet({ k: 'wear', date: calSel, ids: [] })}><Icon n="plus" /></button></header>
    <main>
      <div className="card"><div className="row between" style={{ marginBottom: 8 }}>
        <button className="icon-btn" aria-label="الشهر التالي" onClick={() => nav(1)}>›</button><b>{new Date(y, m - 1, 1).toLocaleDateString('ar-AE', { month: 'long', year: 'numeric' })}</b><button className="icon-btn" aria-label="الشهر السابق" onClick={() => nav(-1)}>‹</button></div>
        <div className="cal">{DN.map(d => <div className="h" key={d}>{d}</div>)}{Array.from({ length: first }, (_, i) => <div key={'e' + i} />)}
          {Array.from({ length: dim }, (_, i) => { const k = toISO(new Date(y, m - 1, i + 1)); return <button key={k} className={[has.has(k) && 'has', k === todayISO() && 'today', k === calSel && 'sel'].filter(Boolean).join(' ')} onClick={() => ui({ calSel: k })}>{i + 1}</button>; })}</div></div>
      <div className="card"><div className="row between"><h3 style={{ margin: 0 }}>{fmtLong(calSel)}</h3><button className="btn sm" onClick={() => openSheet({ k: 'wear', date: calSel, ids: [] })}>+ سجّل</button></div>
        {ws.length ? ws.map(w => <div key={w.id} style={{ marginTop: 12 }}><div className="row"><div className="minilook"><Avatar sel={selectionFromIds(s, w.itemIds)} mini /></div>
          <div style={{ flex: 1 }}><div className="muted">{w.itemIds.length} قطع</div>{w.itemIds.map(id => s.items.find(i => i.id === id)).filter(Boolean).map(i => <span key={i!.id} className="pill" style={{ display: 'inline-block', margin: 2 }}>{i!.name}</span>)}{w.note && <p className="muted" style={{ margin: '6px 0 0' }}>{w.note}</p>}</div>
          <button className="icon-btn" aria-label="حذف" onClick={async () => { if (await ask({ title: 'حذف هذا السجل؟', confirm: 'حذف', danger: true })) { set(st => deleteWear(st, w.id)); if (w.photoId) void platform.images.remove(w.photoId); } }}><Icon n="trash" /></button></div>
          {w.photoId && <img className="photo" src={platform.images.url(w.photoId)} alt="" />}</div>) : <p className="muted">ما سجلت لبس في هذا اليوم.</p>}</div>
    </main></>;
}
