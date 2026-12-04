import { openSheet } from '../../store';
import { Icon, useS, Empty } from '../common';
import { tripSummary } from '../../core/selectors';
import { fmtShort } from '../fmt';
import { useT } from '../i18n';

export function Trips() {
  const { t, rtl } = useT(); const s = useS(); const add = () => openSheet({ k: 'trip' });
  return <><header className="top"><h1>{t('tab.trips')}</h1><button className="icon-btn" aria-label={t('newTrip')} onClick={add}><Icon n="plus" /></button></header>
    <main>{s.trips.length ? s.trips.map(tr => <button key={tr.id} className="card" onClick={() => openSheet({ k: 'tripView', id: tr.id })}>
      <div className="row between"><b style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 'var(--fs-20)' }}>{tr.name}</b><span className="pill">{t('pieceCount', { n: tripSummary(s, tr).unique.length })}</span></div>
      <div className="muted" style={{ marginTop: 'var(--sp-1)' }}>{tr.start && fmtShort(tr.start)}{tr.end && (rtl ? ' ← ' : ' → ') + fmtShort(tr.end)}{(tr.start || tr.end) && ' · '}{t('lookCount', { n: tr.lookIds.length })}</div></button>)
      : <Empty icon="trips" title={t('tripsEmpty')} action={<button className="btn" onClick={add}>{t('newTrip')}</button>}>{t('tripsEmptyBody')}</Empty>}</main></>;
}
