import { useData, toast, useAuth, backendOn, setGuest } from '../../store';
import { useS, Thumb, Empty } from '../common';
import { categoryTotals, hasUncategorized, itemCat, idleItems, mostWorn, totalPieces, wardrobeValue, wearInfo } from '../../core/selectors';
import { allImageIds } from '../../core/images';
import { migrate } from '../../core/migrate';
import { todayISO } from '../../core/dates';
import { platform } from '../../platform';
import { useT } from '../i18n';
import { LangSwitch } from '../LangSwitch';
import type { Item } from '../../core/types';

const Row = ({ it, right }: { it: Item; right: React.ReactNode }) => { const { cat } = useT(); return <div className="li"><div className="th"><Thumb it={it} /></div><div className="grow"><b>{it.name}</b><small className="muted">{cat(itemCat(useData.getState().s, it))}</small></div>{right}</div>; };
export function Stats() {
  const { t, cat } = useT(); const s = useS(); const replace = useData(d => d.replace); const val = wardrobeValue(s);
  const idle = idleItems(s, todayISO()), top = mostWorn(s);
  const catIds = [...s.categories.map(c => c.id), ...(hasUncategorized(s) ? [''] : [])];
  const maxP = Math.max(1, ...catIds.map(k => categoryTotals(s, k).pieces));
  const all = s.items.map(item => ({ item, ...wearInfo(s, item.id) })).sort((a, b) => b.count - a.count);
  const exportData = async () => {
    const ids = allImageIds(s);
    await platform.files.exportText(`khizanati-${todayISO()}.json`, JSON.stringify({ state: s, images: await platform.images.exportAll(ids) }));
  };
  const importData = async () => {
    const text = await platform.files.importText(); if (!text) return;
    try { const j = JSON.parse(text); await platform.images.importAll(j.images ?? {}); replace(migrate(j.state ?? j)); toast(t('imported')); } catch { toast(t('badFile')); }
  };
  const me = useAuth(a => a.me);
  const account = backendOn() && <div className="card"><h3>{t('accountCard')}</h3>{me
    ? <><p className="muted" style={{ marginTop: 0 }}>{t('signedAs', { u: me.username })}</p><button className="btn line" onClick={() => void platform.backend.auth.signOut()}>{t('signOut')}</button></>
    : <><p className="muted" style={{ marginTop: 0 }}>{t('guestMode')}</p><button className="btn" onClick={() => void setGuest(false)}>{t('signIn')}</button></>}</div>;
  const lang = <>{account}<div className="card"><h3>{t('langCard')}</h3><LangSwitch /></div></>;
  if (!s.items.length) return <><header className="top"><h1>{t('statsTitle')}</h1></header><main>
    <Empty icon="stats" title={t('statsEmpty')} action={<button className="btn line" onClick={importData}>{t('importBackup')}</button>}>{t('statsEmptyBody')}</Empty>{lang}</main></>;
  return <><header className="top"><h1>{t('statsTitle')}</h1></header><main>
    <div className="card"><div className="stat"><div><b>{totalPieces(s)}</b><small>{t('totalLbl')}</small></div><div><b>{s.wears.length}</b><small>{t('daysLbl')}</small></div><div><b>{val ? Math.round(val) : '—'}</b><small>{t('valueLbl')}</small></div></div></div>
    <div className="card"><h3>{t('byCat')}</h3>{catIds.map(k => { const c = categoryTotals(s, k); return <div className="li" key={k} style={{ display: 'block' }}>
      <div className="row"><div className="grow"><b>{cat(k)}</b></div><span className="pill">{t('kinds', { n: c.kinds })}</span><span className="pill">{t('pieceCount', { n: c.pieces })}</span>{c.duplicated > 0 && <span className="pill warn">{t('dupes', { n: c.duplicated })}</span>}</div>
      <div className="bar" aria-hidden="true"><i style={{ width: `${Math.round((c.pieces / maxP) * 100)}%` }} /></div></div>; })}</div>
    <div className="card"><h3>{t('idleTitle')}</h3>{idle.length ? idle.map(r => <Row key={r.item.id} it={r.item} right={<span className={'pill ' + (r.days === null ? 'warn' : '')}>{r.days === null ? t('never') : t('daysAgo', { n: r.days })}</span>} />) : <p className="empty-inline">{t('idleNone')}</p>}</div>
    <div className="card"><h3>{t('mostWorn')}</h3>{top.length ? top.map(r => <Row key={r.item.id} it={r.item} right={<span className="pill">{t('timesN', { n: r.count })}</span>} />) : <p className="empty-inline">{t('mostNone')}</p>}</div>
    <div className="card"><h3>{t('allPieces')}</h3>{all.length ? all.map(r => <Row key={r.item.id} it={r.item} right={<span className="pill">{r.count}×</span>} />) : <p className="empty-inline">{t('noPieces')}</p>}</div>
    {lang}
    <div className="card"><h3>{t('myData')}</h3><div className="row wrap"><button className="btn sm line" onClick={exportData}>{t('exportBackup')}</button><button className="btn sm line" onClick={importData}>{t('importShort')}</button></div></div>
  </main></>;
}
