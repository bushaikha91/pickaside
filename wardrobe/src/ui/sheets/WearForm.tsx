import { useState } from 'react';
import { useData, closeSheet, toast, ui } from '../../store';
import { Icon, Sheet, Thumb, useS } from '../common';
import { addWear } from '../../core/reducers';
import { todayISO } from '../../core/dates';
import { uid } from '../../core/ids';
import { platform } from '../../platform';
import { useT } from '../i18n';

export function WearForm({ date: d0, ids: i0 }: { date: string; ids: string[] }) {
  const { t } = useT(); const s = useS(); const set = useData(d => d.set);
  const [date, setDate] = useState(d0), [ids, setIds] = useState(i0), [note, setNote] = useState(''), [photo, setPhoto] = useState<string | undefined>();
  const toggle = (id: string) => setIds(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);
  const pickPhoto = async () => { const b = await platform.media.pick('any'); if (b) { if (photo) void platform.images.remove(photo); setPhoto(await platform.images.put(b)); } };
  const cancel = () => { if (photo) void platform.images.remove(photo); closeSheet(); };
  const save = () => {
    if (!ids.length) return toast(t('pickPieces'));
    const dt = date || todayISO(); set(st => addWear(st, { id: uid(), date: dt, itemIds: ids, photoId: photo, note: note.trim() }));
    ui({ calSel: dt, calMonth: dt.slice(0, 7), tab: 'log' }); closeSheet(); toast(t('wearLogged'));
  };
  return <Sheet onClose={cancel}><h2>{t('wearTitle')}</h2>
    <label className="f"><span>{t('dateLbl')}</span><input type="date" value={date} max={todayISO()} onChange={e => setDate(e.target.value)} /></label>
    <div className="card"><h3>{t('piecesN', { n: ids.length })}</h3>
      {s.sets.length > 0 && <div className="chips" aria-label={t('setsRow')}>{s.sets.map(x => <button key={x.id} className="chip" onClick={() => setIds(a => [...new Set([...a, ...x.itemIds])])}>{x.name}</button>)}</div>}
      {s.looks.length > 0 && <div className="chips">{s.looks.map(l => <button key={l.id} className="chip" onClick={() => setIds([...l.itemIds])}>{l.name}</button>)}</div>}
      <div className="thumbs wrap">{s.items.map(i => <button key={i.id} title={i.name} aria-label={i.name} aria-pressed={ids.includes(i.id)} className={'th ' + (ids.includes(i.id) ? 'on' : '')} onClick={() => toggle(i.id)}><Thumb it={i} /></button>)}{!s.items.length && <span className="empty-inline">{t('addPiecesFirst')}</span>}</div></div>
    <div className="card"><h3>{t('myPhoto')}</h3><button className="btn ghost sm" onClick={pickPhoto}><Icon n="camera" />{t('pickPhoto')}</button>{photo && <img className="photo" src={platform.images.url(photo)} alt="" />}</div>
    <label className="f"><span>{t('noteLbl')}</span><input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder={t('notePh')} /></label>
    <div className="row"><button className="btn" style={{ flex: 1 }} onClick={save}>{t('save')}</button><button className="btn line" onClick={cancel}>{t('cancel')}</button></div></Sheet>;
}
