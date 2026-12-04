import { useEffect, useRef, useState } from 'react';
import { COLOR_NAMES, colorFamily } from '../../core/color';
import { guessKind, kindName, kindRequired, kindsFor } from '../../core/kinds';
import { createKind } from '../kindActions';
import { useData, useUI, ui, closeSheet, toast, ask, openSheet, backendOn } from '../../store';
import { ColorPicker, Icon, Sheet, useS } from '../common';
import { TYPES } from '../../core/constants';
import { useT } from '../i18n';
import { deleteItem, upsertItem } from '../../core/reducers';
import { selectionFromIds, wearInfo } from '../../core/selectors';
import { availability, setPieceStatus, confirmStatus, setDormant } from '../../core/status';
import type { Cleanliness, Location } from '../../core/types';
import { todayISO } from '../../core/dates';
import { fmtLong, fmtShort } from '../fmt';
import { uid } from '../../core/ids';
import { platform } from '../../platform';
import type { Item, ItemType } from '../../core/types';
import { createCategory } from '../catActions';
import { GalleryEditor, GalleryView } from '../Gallery';

const NEW = '__new__';

export function ItemForm({ id, type }: { id?: string; type?: string }) {
  const { t, lang, cat, type: typeLabel } = useT(); const s = useS(); const set = useData(d => d.set);
  const orig = s.items.find(i => i.id === id);
  const [d, setD] = useState<Item>(() => orig ?? { id: uid(), name: '', type: (type as ItemType) || 'top', cat: useData.getState().s.categories[0]?.id ?? '', color: '#8b6f4e', brand: '', size: '', kind: '', price: null, link: '', notes: '', qty: 1, images: [], added: todayISO() });
  const colorTouched = useRef(!!orig); const prevCover = useRef(orig?.images[0]?.id); const [colorAuto, setColorAuto] = useState(false);
  const cover = d.images[0]?.id;
  useEffect(() => { // صورة الغلاف تغيّرت: اقرأ لونها ما لم يختر المستخدم لوناً بنفسه
    if (cover === prevCover.current) return; prevCover.current = cover; if (!cover || colorTouched.current) return;
    const u = platform.images.url(cover); if (!u) return; let on = true;
    void fetch(u).then(r => r.blob()).then(platform.readColor).then(c => { if (on && c && !colorTouched.current) { setD(x => ({ ...x, color: c })); setColorAuto(true); } }).catch(() => { /* اللون اختياري */ });
    return () => { on = false; };
  }, [cover]);
  const pickColor = (c: string) => { colorTouched.current = true; setColorAuto(false); up('color', c); };
  const created = useRef<string[]>([]); // صور أُنشئت في هذه الجلسة (تُحذف عند الإلغاء)
  const newCat = async () => {
    const name = await ask({ title: t('newCatTitle'), input: '', confirm: t('addCat') });
    if (typeof name === 'string') { const id = createCategory(name); if (id) setD(x => ({ ...x, cat: id })); }
  };
  const kinds = kindsFor({ ...s, kinds: s.kinds }, d.type); const needKind = kindRequired(s, d.type);
  const setType = (ty: ItemType) => setD(x => ({ ...x, type: ty, kind: s.kinds.some(k => k.id === x.kind && k.type === ty) ? x.kind : guessKind(s.kinds, ty, x.name) }));
  const newKind = async () => {
    const name = await ask({ title: t('newKindTitle'), input: '', confirm: t('addKind') });
    if (typeof name === 'string') { const id = createKind(name, d.type); if (id) setD(x => ({ ...x, kind: id })); }
  };
  const fam = colorFamily(d.color);
  const up = <K extends keyof Item>(k: K, v: Item[K]) => setD(x => ({ ...x, [k]: v }));
  const cancel = () => { created.current.forEach(x => void platform.images.remove(x)); closeSheet(); };
  const save = () => {
    if (!d.name.trim()) return toast(t('nameFirst'));
    if (needKind && !d.kind) return toast(t('kindFirst'));
    const keep = new Set(d.images.map(x => x.id));
    created.current.filter(x => !keep.has(x)).forEach(x => void platform.images.remove(x)); // أُضيفت ثم أُزيلت قبل الحفظ
    orig?.images.filter(x => !keep.has(x.id)).forEach(x => void platform.images.remove(x.id)); // أزالها المستخدم من قطعة محفوظة
    set(st => upsertItem(st, { ...d, name: d.name.trim(), qty: Math.max(1, d.qty || 1) })); closeSheet(); toast(t('saved'));
  };
  const del = async () => { if (!(await ask({ title: t('delItemQ'), confirm: t('del'), danger: true }))) return; [...d.images.map(x => x.id), ...created.current].forEach(x => void platform.images.remove(x)); set(st => deleteItem(st, d.id)); closeSheet(); };
  const hasMore = !!(d.brand || d.price != null || d.link || d.notes);
  return <Sheet onClose={cancel}><h2>{orig ? t('editItem') : t('newItem')}</h2>
    <GalleryEditor value={d.images} onChange={v => up('images', v)} onCreated={id => created.current.push(id)} onLink={u => { if (!d.link) up('link', u); }} />
    <label className="f"><span>{t('nameLbl')}</span><input type="text" value={d.name} onChange={e => { const name = e.target.value; setD(x => ({ ...x, name, kind: x.kind || guessKind(s.kinds, x.type, name) })); }} placeholder={t('namePh')} /></label>
    <label className="f"><span>{t('kindLbl')}{needKind ? ' *' : ''}</span><div className="sel"><select value={kinds.some(k => k.id === d.kind) ? d.kind : ''} onChange={e => e.target.value === NEW ? void newKind() : up('kind', e.target.value)}><option value="">{needKind ? t('pickKind') : t('noKind')}</option>{kinds.map(k => <option key={k.id} value={k.id}>{lang === 'en' && k.nameEn ? k.nameEn : k.name}</option>)}<option value={NEW}>{t('newKindOpt')}</option></select><Icon n="down" /></div></label>
    <div className="row" style={{ alignItems: 'flex-start' }}><label className="f" style={{ flex: 1 }}><span>{t('typeLbl')}</span><div className="sel"><select value={d.type} onChange={e => setType(e.target.value as ItemType)}>{Object.keys(TYPES).map(k => <option key={k} value={k}>{typeLabel(k as ItemType)}</option>)}</select><Icon n="down" /></div></label>
      <label className="f" style={{ flex: 1 }}><span>{t('category')}</span><div className="sel"><select value={s.categories.some(c => c.id === d.cat) ? d.cat : ''} onChange={e => e.target.value === NEW ? void newCat() : up('cat', e.target.value)}><option value="">{t('uncat')}</option>{s.categories.map(c => <option key={c.id} value={c.id}>{cat(c.id)}</option>)}<option value={NEW}>{t('newCatOpt')}</option></select><Icon n="down" /></div></label></div>
    <div className="f" style={{ display: 'block', marginBottom: 'var(--sp-3)' }}><span style={{ display: 'block', fontSize: 'var(--fs-14)', marginBottom: 6 }}>{t('colorLbl')}</span><div className="row wrap" style={{ gap: 0 }}><ColorPicker value={d.color} onPick={pickColor} /><input type="color" value={d.color} onChange={e => pickColor(e.target.value)} aria-label={t('customColor')} /></div>
      {fam && <small className="muted" style={{ display: 'block', marginTop: 6 }}>{COLOR_NAMES[fam][lang]}{colorAuto ? ` · ${t('autoColor')}` : ''}</small>}</div>
    <div className="row" style={{ alignItems: 'flex-start' }}><label className="f" style={{ flex: 1 }}><span>{t('sizeLbl')}</span><input type="text" list="sizes" maxLength={20} dir="ltr" value={d.size} onChange={e => up('size', e.target.value)} placeholder="M · 42 · 32/34" /><datalist id="sizes">{['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'Free'].map(z => <option key={z} value={z} />)}</datalist></label>
    <label className="f" style={{ width: 110 }}><span>{t('qtyLbl')}</span><input type="number" inputMode="numeric" min={1} value={d.qty} onChange={e => up('qty', +e.target.value)} /></label></div>
    <details className="more" open={hasMore}><summary><span>{t('moreTitle')}</span><Icon n="down" /></summary><div>
      <div className="row" style={{ alignItems: 'flex-start' }}><label className="f" style={{ flex: 1 }}><span>{t('brandLbl')}</span><input type="text" value={d.brand} onChange={e => up('brand', e.target.value)} /></label>
        <label className="f" style={{ flex: 1 }}><span>{t('priceLbl')}</span><input type="number" inputMode="decimal" value={d.price ?? ''} onChange={e => up('price', e.target.value === '' ? null : +e.target.value)} /></label></div>
      <label className="f"><span>{t('linkLbl')}</span><input type="url" value={d.link} onChange={e => up('link', e.target.value)} /></label>
      <label className="f"><span>{t('notesLbl')}</span><textarea rows={2} value={d.notes} onChange={e => up('notes', e.target.value)} /></label></div></details>
    <div className="row wrap"><button className="btn" style={{ flex: '1 1 120px' }} onClick={save}>{t('save')}</button>{orig && <button className="btn danger" onClick={del}>{t('del')}</button>}<button className="btn line" onClick={cancel}>{t('cancel')}</button></div>
  </Sheet>;
}

const LOCS: Location[] = ['in_closet', 'out_of_closet', 'laundry_basket', 'in_washer', 'drying', 'external_laundry', 'tailor', 'travel_bag', 'other', 'unknown'];
const CLEANS: Cleanliness[] = ['clean', 'worn_rewearable', 'needs_wash', 'washing', 'needs_drying', 'needs_ironing', 'unknown'];
function PiecesCard({ itemId }: { itemId: string }) {
  const { t } = useT(); const s = useS(); const set = useData(d => d.set); const ps = s.pieces.filter(p => p.itemId === itemId); if (!ps.length) return null;
  const ready = ps.filter(p => availability(p.status, p.dormant).available).length;
  const sel = (v: string, opts: string[], pre: string, on: (x: string) => void, label: string) => <div className="sel"><select aria-label={label} value={v} onChange={e => on(e.target.value)}>{opts.map(o => <option key={o} value={o}>{t(pre + o)}</option>)}</select><Icon n="down" /></div>;
  return <div className="card"><div className="row between"><h3 style={{ margin: 0 }}>{t('piecesTitle')}</h3><span className="pill">{t('readyOf', { r: ready, n: ps.length })}</span></div>
    {ps.map((p, ix) => { const a = availability(p.status, p.dormant); return <div key={p.id} style={{ marginTop: 'var(--sp-3)' }}>
      <div className="row between"><b>{ps.length > 1 ? t('pieceNo', { n: ix + 1 }) : t('thisPiece')}</b><span className="pill">{a.available ? t('st.ready') : t('st.unavailable')}</span></div>
      <div className="row" style={{ marginTop: 'var(--sp-2)' }}>
        {sel(p.status.location.value, LOCS, 'loc.', v => set(st => setPieceStatus(st, p.id, { location: v as Location })), t('locLbl'))}
        {sel(p.status.cleanliness.value, CLEANS, 'cln.', v => set(st => setPieceStatus(st, p.id, { cleanliness: v as Cleanliness })), t('clnLbl'))}</div>
      {p.status.location.source !== 'manual' && p.status.location.source !== 'default' && <div className="muted">{t('unconfirmed')} <button className="link-btn" onClick={() => set(st => confirmStatus(st, p.id))}>{t('confirm')}</button></div>}
      <label className="check"><input type="checkbox" checked={p.dormant} onChange={e => set(st => setDormant(st, p.id, e.target.checked))} /><span>{t('dormantLbl')}</span></label></div>; })}</div>;
}

export function ItemView({ id }: { id: string }) {
  const { t, lang, cat, type: typeLabel } = useT(); const s = useS(); const i = s.items.find(x => x.id === id); if (!i) return null;
  const w = wearInfo(s, id); const hist = s.wears.filter(x => x.itemIds.includes(id)).map(x => x.date).sort().reverse().slice(0, 5);
  const tryIt = () => { const sel = selectionFromIds(s, [...[useUI.getState().sel].flatMap(x => [x.outer, x.top, x.base, x.bottom, x.shoes, ...x.acc]).filter((z): z is string => !!z), id]); ui({ sel, tab: 'studio' }); closeSheet(); };
  return <Sheet><h2>{i.name}</h2>
    <GalleryView images={i.images} alt={i.name} fallback={i.color} />
    <div className="card"><div className="row wrap" style={{ gap: 'var(--sp-2)' }}><span className="pill">{typeLabel(i.type)}</span><span className="pill">{cat(i.cat)}</span>{i.brand && <span className="pill">{i.brand}</span>}{i.kind && <span className="pill">{kindName(s, i.kind, lang)}</span>}{i.size && <span className="pill">{t('sizePill', { s: i.size })}</span>}{i.price != null && <span className="pill">{t('currency', { n: i.price })}</span>}<span className="pill">{t('qtyPill', { n: i.qty })}</span></div>
      {i.notes && <p className="muted" style={{ marginTop: 'var(--sp-3)' }}>{i.notes}</p>}{/^https?:\/\//.test(i.link) && <a href={i.link} target="_blank" rel="noopener noreferrer" className="link-btn"><Icon n="ext" />{t('productLink')}</a>}
      <hr /><div className="muted">{t('wornInfo', { n: w.count })} · {w.last ? t('lastWorn', { d: fmtLong(w.last) }) : t('notWornYet')}</div>
      {hist.length > 0 && <div className="muted" style={{ marginTop: 'var(--sp-2)' }}>{hist.map(fmtShort).join(' · ')}</div>}</div>
    <PiecesCard itemId={id} />
    <div className="row wrap"><button className="btn" style={{ flex: 1 }} onClick={() => openSheet({ k: 'item', id })}><Icon n="edit" />{t('edit')}</button><button className="btn ghost" onClick={tryIt}>{t('tryInStudio')}</button>{backendOn() && <button className="btn ghost" onClick={() => openSheet({ k: 'share', what: { kind: 'item', id } })}><Icon n="share" />{t('share')}</button>}<button className="btn line" onClick={closeSheet}>{t('close')}</button></div></Sheet>;
}
