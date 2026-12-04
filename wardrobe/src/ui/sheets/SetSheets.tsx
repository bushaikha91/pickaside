import { useState } from 'react';
import { useData, closeSheet, openSheet, toast, ask, ui, backendOn } from '../../store';
import { Sheet, Thumb, useS, Icon } from '../common';
import { checkSet, deleteSet, upsertSet } from '../../core/reducers';
import { applyIds, setPieces } from '../../core/selectors';
import { todayISO } from '../../core/dates';
import { MIN_SET_PIECES } from '../../core/constants';
import { uid } from '../../core/ids';
import { useT } from '../i18n';
import type { ItemSet } from '../../core/types';

export const SetStack = ({ set }: { set: ItemSet }) => {
  const s = useS(); const pcs = setPieces(s, set);
  return <span className="set-stack" aria-hidden="true">{pcs.slice(0, 4).map(i => <span key={i.id} className="th"><Thumb it={i} /></span>)}{pcs.length > 4 && <span className="th more-n">+{pcs.length - 4}</span>}</span>;
};

export function SetForm({ id }: { id?: string }) {
  const { t, cat, typeShort } = useT(); const s = useS(); const put = useData(d => d.set);
  const [d, setD] = useState<ItemSet>(() => s.sets.find(x => x.id === id) ?? { id: uid(), name: '', itemIds: [], cat: '', notes: '' });
  const toggle = (i: string) => setD(x => ({ ...x, itemIds: x.itemIds.includes(i) ? x.itemIds.filter(y => y !== i) : [...x.itemIds, i] }));
  const save = () => {
    const r = checkSet(d); if (r === 'noName') return toast(t('setNameFirst')); if (r === 'tooFew') return toast(t('setTooFew', { n: MIN_SET_PIECES }));
    put(st => upsertSet(st, d)); toast(t('saved')); id ? openSheet({ k: 'setView', id }) : closeSheet();
  };
  const del = async () => { if (!(await ask({ title: t('delSetQ'), confirm: t('del'), danger: true }))) return; put(st => deleteSet(st, d.id)); closeSheet(); toast(t('setDeleted')); };
  return <Sheet><h2>{id ? t('editSet') : t('newSet')}</h2><p className="muted" style={{ marginTop: 0 }}>{t('setHint')}</p>
    <label className="f"><span>{t('nameLbl')}</span><input type="text" value={d.name} maxLength={40} placeholder={t('setNamePh')} onChange={e => setD({ ...d, name: e.target.value })} /></label>
    <label className="f"><span>{t('category')}</span><div className="sel"><select value={s.categories.some(c => c.id === d.cat) ? d.cat : ''} onChange={e => setD({ ...d, cat: e.target.value })}><option value="">{t('uncat')}</option>{s.categories.map(c => <option key={c.id} value={c.id}>{cat(c.id)}</option>)}</select><Icon n="down" /></div></label>
    <div className="card"><h3>{t('setPieces')} <span className="muted">· {d.itemIds.length}</span></h3>
      {s.items.length === 0 && <p className="empty-inline">{t('addPiecesFirst')}</p>}
      <div className="thumbs wrap">{s.items.map(i => <button key={i.id} className={'th ' + (d.itemIds.includes(i.id) ? 'on' : '')} aria-pressed={d.itemIds.includes(i.id)} aria-label={`${i.name} (${typeShort(i.type)})`} title={i.name} onClick={() => toggle(i.id)}><Thumb it={i} /></button>)}</div></div>
    <label className="f"><span>{t('notesLbl')}</span><textarea rows={2} value={d.notes} onChange={e => setD({ ...d, notes: e.target.value })} /></label>
    <div className="row wrap"><button className="btn" style={{ flex: '1 1 120px' }} onClick={save}>{t('save')}</button>{id && <button className="btn danger" onClick={del}>{t('del')}</button>}<button className="btn line" onClick={() => id ? openSheet({ k: 'setView', id }) : closeSheet()}>{t('cancel')}</button></div></Sheet>;
}

export function SetView({ id }: { id: string }) {
  const { t, cat } = useT(); const s = useS(); const x = s.sets.find(y => y.id === id); if (!x) return null;
  const pcs = setPieces(s, x);
  const tryIt = () => { ui({ sel: applyIds(useUI_sel(), s, x.itemIds), ov: {}, tab: 'studio' }); closeSheet(); };
  return <Sheet><h2>{x.name}</h2>
    <div className="card"><div className="row wrap" style={{ gap: 'var(--sp-2)' }}><span className="pill">{t('pieceCount', { n: pcs.length })}</span>{x.cat && <span className="pill">{cat(x.cat)}</span>}</div>
      {x.notes && <p className="muted" style={{ marginTop: 'var(--sp-3)' }}>{x.notes}</p>}
      <div className="list-pieces">{pcs.map(i => <button key={i.id} className="li" onClick={() => openSheet({ k: 'itemView', id: i.id })}><span className="th"><Thumb it={i} /></span><span className="grow"><b>{i.name}</b></span></button>)}</div></div>
    <div className="row wrap"><button className="btn" style={{ flex: 1 }} onClick={tryIt}>{t('tryInStudio')}</button><button className="btn ghost" onClick={() => openSheet({ k: 'wear', date: todayISO(), ids: x.itemIds })}>{t('wornToday')}</button>{backendOn() && <button className="btn ghost" onClick={() => openSheet({ k: 'share', what: { kind: 'set', id } })}><Icon n="share" />{t('share')}</button>}</div>
    <div className="row wrap" style={{ marginTop: 'var(--sp-3)' }}><button className="btn line" style={{ flex: 1 }} onClick={() => openSheet({ k: 'set', id })}><Icon n="edit" />{t('edit')}</button><button className="btn line" onClick={closeSheet}>{t('close')}</button></div></Sheet>;
}
import { useUI } from '../../store';
const useUI_sel = () => useUI.getState().sel;
