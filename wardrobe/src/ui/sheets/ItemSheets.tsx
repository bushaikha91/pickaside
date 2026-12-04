import { useRef, useState } from 'react';
import { useData, useUI, ui, closeSheet, toast, ask, openSheet } from '../../store';
import { ColorPicker, Icon, Img, Sheet, Skel, useS } from '../common';
import { TYPES } from '../../core/constants';
import { useT } from '../i18n';
import { deleteItem, upsertItem } from '../../core/reducers';
import { selectionFromIds, wearInfo } from '../../core/selectors';
import { todayISO } from '../../core/dates';
import { fmtLong, fmtShort } from '../fmt';
import { uid } from '../../core/ids';
import { platform } from '../../platform';
import type { Item, ItemType } from '../../core/types';
import { createCategory } from '../catActions';

const NEW = '__new__';

export function ItemForm({ id, type }: { id?: string; type?: string }) {
  const { t, cat, type: typeLabel } = useT(); const s = useS(); const set = useData(d => d.set);
  const orig = s.items.find(i => i.id === id);
  const [d, setD] = useState<Item>(() => orig ?? { id: uid(), name: '', type: (type as ItemType) || 'top', cat: useData.getState().s.categories[0]?.id ?? '', color: '#8b6f4e', brand: '', price: null, link: '', notes: '', qty: 1, added: todayISO() });
  const [url, setUrl] = useState(''); const [enh, setEnh] = useState(true); const [busy, setBusy] = useState(false);
  const created = useRef<string[]>([]); // صور أُنشئت في هذه الجلسة (تُحذف عند الإلغاء)
  const newCat = async () => {
    const name = await ask({ title: t('newCatTitle'), input: '', confirm: t('addCat') });
    if (typeof name === 'string') { const id = createCategory(name); if (id) setD(x => ({ ...x, cat: id })); }
  };
  const up = <K extends keyof Item>(k: K, v: Item[K]) => setD(x => ({ ...x, [k]: v }));
  const setImage = async (blob: Blob | null) => {
    if (!blob) return; setBusy(true);
    try {
      const out = enh ? await platform.enhancer.enhance(blob, { removeBackground: true }).catch(() => blob) : blob;
      const nid = await platform.images.put(out); created.current.push(nid); up('imageId', nid);
    } finally { setBusy(false); }
  };
  const fetchUrl = async () => {
    if (!url.trim()) return toast(t('pasteUrl'));
    if (!d.link) up('link', url.trim());
    const b = await platform.fetchImage(url.trim()); b ? await setImage(b) : toast(t('blocked'));
  };
  const cancel = () => { created.current.forEach(x => void platform.images.remove(x)); closeSheet(); };
  const save = () => {
    if (!d.name.trim()) return toast(t('nameFirst'));
    created.current.filter(x => x !== d.imageId).forEach(x => void platform.images.remove(x));
    if (orig?.imageId && orig.imageId !== d.imageId) void platform.images.remove(orig.imageId);
    set(st => upsertItem(st, { ...d, name: d.name.trim(), qty: Math.max(1, d.qty || 1) })); closeSheet(); toast(t('saved'));
  };
  const del = async () => { if (!(await ask({ title: t('delItemQ'), confirm: t('del'), danger: true }))) return; if (d.imageId) void platform.images.remove(d.imageId); set(st => deleteItem(st, d.id)); closeSheet(); };
  const hasMore = !!(d.brand || d.price != null || d.link || d.notes);
  return <Sheet onClose={cancel}><h2>{orig ? t('editItem') : t('newItem')}</h2>
    <div className="card"><h3>{t('photoTitle')}</h3>
      <div className="row wrap"><button className="btn ghost sm" onClick={async () => setImage(await platform.media.pick('any'))}><Icon n="camera" />{t('uploadShoot')}</button>
        <button className="btn sm line" onClick={fetchUrl}><Icon n="link" />{t('fetchUrlBtn')}</button></div>
      <input type="url" aria-label={t('imgUrlLabel')} placeholder={t('imgUrlPh')} value={url} onChange={e => setUrl(e.target.value)} style={{ marginTop: 'var(--sp-3)' }} />
      <label className="check" style={{ marginTop: 'var(--sp-1)' }}><input type="checkbox" checked={enh} onChange={e => setEnh(e.target.checked)} /><span className="muted">{t('enhance')}</span></label>
      {(busy || d.imageId) && <div className={'preview has'} aria-live="polite">
        {busy ? <><Skel w="100%" h={140} r={0} /><span className="muted" style={{ position: 'absolute' }}>{t('enhancing')}</span></> : d.imageId && <div className="img-wrap"><Img id={d.imageId} /></div>}</div>}</div>
    <label className="f"><span>{t('nameLbl')}</span><input type="text" value={d.name} onChange={e => up('name', e.target.value)} placeholder={t('namePh')} /></label>
    <div className="row" style={{ alignItems: 'flex-start' }}><label className="f" style={{ flex: 1 }}><span>{t('typeLbl')}</span><div className="sel"><select value={d.type} onChange={e => up('type', e.target.value as ItemType)}>{Object.keys(TYPES).map(k => <option key={k} value={k}>{typeLabel(k as ItemType)}</option>)}</select><Icon n="down" /></div></label>
      <label className="f" style={{ flex: 1 }}><span>{t('category')}</span><div className="sel"><select value={s.categories.some(c => c.id === d.cat) ? d.cat : ''} onChange={e => e.target.value === NEW ? void newCat() : up('cat', e.target.value)}><option value="">{t('uncat')}</option>{s.categories.map(c => <option key={c.id} value={c.id}>{cat(c.id)}</option>)}<option value={NEW}>{t('newCatOpt')}</option></select><Icon n="down" /></div></label></div>
    <div className="f" style={{ display: 'block', marginBottom: 'var(--sp-3)' }}><span style={{ display: 'block', fontSize: 'var(--fs-14)', marginBottom: 6 }}>{t('colorLbl')}</span><div className="row wrap" style={{ gap: 0 }}><ColorPicker value={d.color} onPick={c => up('color', c)} /><input type="color" value={d.color} onChange={e => up('color', e.target.value)} aria-label={t('customColor')} /></div></div>
    <label className="f" style={{ width: 120 }}><span>{t('qtyLbl')}</span><input type="number" inputMode="numeric" min={1} value={d.qty} onChange={e => up('qty', +e.target.value)} /></label>
    <details className="more" open={hasMore}><summary><span>{t('moreTitle')}</span><Icon n="down" /></summary><div>
      <div className="row" style={{ alignItems: 'flex-start' }}><label className="f" style={{ flex: 1 }}><span>{t('brandLbl')}</span><input type="text" value={d.brand} onChange={e => up('brand', e.target.value)} /></label>
        <label className="f" style={{ flex: 1 }}><span>{t('priceLbl')}</span><input type="number" inputMode="decimal" value={d.price ?? ''} onChange={e => up('price', e.target.value === '' ? null : +e.target.value)} /></label></div>
      <label className="f"><span>{t('linkLbl')}</span><input type="url" value={d.link} onChange={e => up('link', e.target.value)} /></label>
      <label className="f"><span>{t('notesLbl')}</span><textarea rows={2} value={d.notes} onChange={e => up('notes', e.target.value)} /></label></div></details>
    <div className="row wrap"><button className="btn" style={{ flex: '1 1 120px' }} onClick={save}>{t('save')}</button>{orig && <button className="btn danger" onClick={del}>{t('del')}</button>}<button className="btn line" onClick={cancel}>{t('cancel')}</button></div>
  </Sheet>;
}

export function ItemView({ id }: { id: string }) {
  const { t, cat, type: typeLabel } = useT(); const s = useS(); const i = s.items.find(x => x.id === id); if (!i) return null;
  const w = wearInfo(s, id); const hist = s.wears.filter(x => x.itemIds.includes(id)).map(x => x.date).sort().reverse().slice(0, 5);
  const tryIt = () => { const sel = selectionFromIds(s, [...[useUI.getState().sel].flatMap(x => [x.outer, x.top, x.base, x.bottom, x.shoes, ...x.acc]).filter((z): z is string => !!z), id]); ui({ sel, tab: 'studio' }); closeSheet(); };
  return <Sheet><h2>{i.name}</h2>
    <div className="preview has" style={{ marginTop: 0, marginBottom: 'var(--sp-3)', minHeight: 200 }}>{i.imageId ? <div className="img-wrap" style={{ maxHeight: 260 }}><Img id={i.imageId} alt={i.name} /></div> : <div className="swatch" style={{ background: i.color, width: 120 }} />}</div>
    <div className="card"><div className="row wrap" style={{ gap: 'var(--sp-2)' }}><span className="pill">{typeLabel(i.type)}</span><span className="pill">{cat(i.cat)}</span>{i.brand && <span className="pill">{i.brand}</span>}{i.price != null && <span className="pill">{t('currency', { n: i.price })}</span>}<span className="pill">{t('qtyPill', { n: i.qty })}</span></div>
      {i.notes && <p className="muted" style={{ marginTop: 'var(--sp-3)' }}>{i.notes}</p>}{/^https?:\/\//.test(i.link) && <a href={i.link} target="_blank" rel="noopener noreferrer" className="link-btn"><Icon n="ext" />{t('productLink')}</a>}
      <hr /><div className="muted">{t('wornInfo', { n: w.count })} · {w.last ? t('lastWorn', { d: fmtLong(w.last) }) : t('notWornYet')}</div>
      {hist.length > 0 && <div className="muted" style={{ marginTop: 'var(--sp-2)' }}>{hist.map(fmtShort).join(' · ')}</div>}</div>
    <div className="row wrap"><button className="btn" style={{ flex: 1 }} onClick={() => openSheet({ k: 'item', id })}><Icon n="edit" />{t('edit')}</button><button className="btn ghost" onClick={tryIt}>{t('tryInStudio')}</button><button className="btn line" onClick={closeSheet}>{t('close')}</button></div></Sheet>;
}
