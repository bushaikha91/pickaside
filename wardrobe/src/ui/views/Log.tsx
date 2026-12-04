import { useUI, ui, openSheet, ask, backendOn } from '../../store';
import { useData } from '../../store';
import { Avatar, Icon, useS } from '../common';
import { selectionFromIds } from '../../core/selectors';
import { deleteWear } from '../../core/reducers';
import { toISO, todayISO } from '../../core/dates';
import { fmtLong, fmtMonth } from '../fmt';
import { platform } from '../../platform';
import { useT } from '../i18n';

export function Log() {
  const { t, rtl, days } = useT(); const s = useS(); const { calMonth, calSel } = useUI(); const set = useData(d => d.set);
  const [y, m] = calMonth.split('-').map(Number); const first = new Date(y, m - 1, 1).getDay(), dim = new Date(y, m, 0).getDate();
  const has = new Set(s.wears.map(w => w.date)); const ws = s.wears.filter(w => w.date === calSel);
  const nav = (d: number) => { const n = new Date(y, m - 1 + d, 1); ui({ calMonth: toISO(n).slice(0, 7) }); };
  const add = () => openSheet({ k: 'wear', date: calSel, ids: [] });
  return <><header className="top"><h1>{t('tab.log')}</h1><button className="icon-btn" aria-label={t('logWear')} onClick={add}><Icon n="plus" /></button></header>
    <main>
      <div className="card calc"><div className="row between cal-nav">
        {/* السابق في بداية السطر دائماً: RTL يمين (سهم لليمين)، LTR يسار (سهم لليسار) */}
        <button className="icon-btn" aria-label={t('prevMonth')} onClick={() => nav(-1)}><Icon n={rtl ? 'chev-r' : 'chev-l'} /></button>
        <b>{fmtMonth(y, m)}</b>
        <button className="icon-btn" aria-label={t('nextMonth')} onClick={() => nav(1)}><Icon n={rtl ? 'chev-l' : 'chev-r'} /></button></div>
        <div className="cal">{days.map(d => <div className="h" key={d}>{d}</div>)}{Array.from({ length: first }, (_, i) => <div key={'e' + i} />)}
          {Array.from({ length: dim }, (_, i) => { const k = toISO(new Date(y, m - 1, i + 1)); return <button key={k} aria-label={fmtLong(k) + (has.has(k) ? t('hasEntry') : '')} aria-pressed={k === calSel} className={[has.has(k) && 'has', k === todayISO() && 'today', k === calSel && 'sel'].filter(Boolean).join(' ')} onClick={() => ui({ calSel: k })}>{i + 1}</button>; })}</div></div>
      <div className="card"><div className="row between" style={{ marginBottom: ws.length ? 'var(--sp-2)' : 0 }}><h3 style={{ margin: 0 }}>{fmtLong(calSel)}</h3><button className="btn sm" onClick={add}><Icon n="plus" />{t('logBtn')}</button></div>
        {ws.length ? ws.map(w => <div key={w.id} style={{ marginTop: 'var(--sp-3)' }}><div className="row" style={{ alignItems: 'flex-start' }}><div className="minilook"><Avatar sel={selectionFromIds(s, w.itemIds)} mini /></div>
          <div style={{ flex: 1, minWidth: 0 }}><div className="muted">{t('nPieces', { n: w.itemIds.length })}</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-1)', marginTop: 'var(--sp-1)' }}>{w.itemIds.map(id => s.items.find(i => i.id === id)).filter(Boolean).map(i => <span key={i!.id} className="pill">{i!.name}</span>)}</div>{w.note && <p className="muted" style={{ margin: 'var(--sp-2) 0 0' }}>{w.note}</p>}</div>
          {backendOn() && <button className="icon-btn" aria-label={t('share')} onClick={() => openSheet({ k: 'share', what: { kind: 'wear', id: w.id } })}><Icon n="share" /></button>}
          <button className="icon-btn" aria-label={t('delEntry')} onClick={async () => { if (await ask({ title: t('delEntryQ'), confirm: t('del'), danger: true })) { set(st => deleteWear(st, w.id)); if (w.photoId) void platform.images.remove(w.photoId); } }}><Icon n="trash" /></button></div>
          {w.photoId && <img className="photo" src={platform.images.url(w.photoId)} alt="" />}</div>) : <p className="empty-inline">{t('noWear')}</p>}</div>
    </main></>;
}
