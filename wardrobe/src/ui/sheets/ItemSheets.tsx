import { useRef, useState } from 'react';
import { useData, useUI, ui, closeSheet, toast, ask, openSheet } from '../../store';
import { ColorPicker, Img, Sheet, useS } from '../common';
import { CATS, TYPES } from '../../core/constants';
import { deleteItem, upsertItem } from '../../core/reducers';
import { selectionFromIds, wearInfo } from '../../core/selectors';
import { fmtLong, fmtShort, todayISO } from '../../core/dates';
import { uid } from '../../core/ids';
import { platform } from '../../platform';
import type { Category, Item, ItemType } from '../../core/types';

export function ItemForm({ id, type }: { id?: string; type?: string }) {
  const s = useS(); const set = useData(d => d.set);
  const orig = s.items.find(i => i.id === id);
  const [d, setD] = useState<Item>(() => orig ?? { id: uid(), name: '', type: (type as ItemType) || 'top', cat: 'casual', color: '#8b6f4e', brand: '', price: null, link: '', notes: '', qty: 1, added: todayISO() });
  const [url, setUrl] = useState(''); const [enh, setEnh] = useState(true); const [busy, setBusy] = useState(false);
  const created = useRef<string[]>([]); // صور أُنشئت في هذه الجلسة (تُحذف عند الإلغاء)
  const up = <K extends keyof Item>(k: K, v: Item[K]) => setD(x => ({ ...x, [k]: v }));
  const setImage = async (blob: Blob | null) => {
    if (!blob) return; setBusy(true);
    try {
      const out = enh ? await platform.enhancer.enhance(blob, { removeBackground: true }).catch(() => blob) : blob;
      const nid = await platform.images.put(out); created.current.push(nid); up('imageId', nid);
    } finally { setBusy(false); }
  };
  const fetchUrl = async () => {
    if (!url.trim()) return toast('الصق رابط الصورة');
    if (!d.link) up('link', url.trim());
    const b = await platform.fetchImage(url.trim()); b ? await setImage(b) : toast('الموقع يمنع جلب الصورة. نزّلها وارفعها يدوياً');
  };
  const cancel = () => { created.current.forEach(x => void platform.images.remove(x)); closeSheet(); };
  const save = () => {
    if (!d.name.trim()) return toast('اكتب اسم القطعة');
    created.current.filter(x => x !== d.imageId).forEach(x => void platform.images.remove(x));
    if (orig?.imageId && orig.imageId !== d.imageId) void platform.images.remove(orig.imageId);
    set(st => upsertItem(st, { ...d, name: d.name.trim(), qty: Math.max(1, d.qty || 1) })); closeSheet(); toast('تم الحفظ');
  };
  const del = async () => { if (!(await ask({ title: 'حذف هذه القطعة؟', confirm: 'حذف', danger: true }))) return; if (d.imageId) void platform.images.remove(d.imageId); set(st => deleteItem(st, d.id)); closeSheet(); };
  return <Sheet onClose={cancel}><h2>{orig ? 'تعديل القطعة' : 'قطعة جديدة'}</h2>
    <div className="card"><h3>صورة المنتج</h3>
      <div className="row wrap"><button className="btn ghost sm" onClick={async () => setImage(await platform.media.pick('any'))}>رفع / تصوير</button>
        <input type="url" placeholder="أو الصق رابط الصورة المباشر" value={url} onChange={e => setUrl(e.target.value)} style={{ flex: 1, minWidth: 150 }} /></div>
      <div className="row" style={{ marginTop: 10 }}><button className="btn sm line" onClick={fetchUrl}>جلب الصورة</button>
        <label className="row muted" style={{ gap: 6 }}><input type="checkbox" checked={enh} onChange={e => setEnh(e.target.checked)} /> تحسين تلقائي (إزالة الخلفية + ظل)</label></div>
      <div style={{ marginTop: 10, background: '#efe6d6', borderRadius: 14, minHeight: busy || d.imageId ? 120 : 0, display: 'grid', placeItems: 'center' }}>
        {busy ? <span className="muted">جاري المعالجة…</span> : d.imageId && <div style={{ width: '100%', maxHeight: 220, display: 'grid' }}><Img id={d.imageId} /></div>}</div></div>
    <label className="f"><span>الاسم</span><input type="text" value={d.name} onChange={e => up('name', e.target.value)} placeholder="مثال: جاكيت جلد بني" /></label>
    <div className="row"><label className="f" style={{ flex: 1 }}><span>النوع</span><select value={d.type} onChange={e => up('type', e.target.value as ItemType)}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="f" style={{ flex: 1 }}><span>التصنيف</span><select value={d.cat} onChange={e => up('cat', e.target.value as Category)}>{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label></div>
    <label className="f"><span>اللون</span><div className="row wrap"><ColorPicker value={d.color} onPick={c => up('color', c)} /><input type="color" value={d.color} onChange={e => up('color', e.target.value)} aria-label="لون مخصص" style={{ width: 36, height: 32, padding: 0, border: 0, background: 'none' }} /></div></label>
    <div className="row"><label className="f" style={{ flex: 1 }}><span>الماركة (اختياري)</span><input type="text" value={d.brand} onChange={e => up('brand', e.target.value)} /></label>
      <label className="f" style={{ flex: 1 }}><span>السعر (اختياري)</span><input type="number" inputMode="decimal" value={d.price ?? ''} onChange={e => up('price', e.target.value === '' ? null : +e.target.value)} /></label></div>
    <div className="row"><label className="f" style={{ flex: 1 }}><span>رابط المنتج (اختياري)</span><input type="url" value={d.link} onChange={e => up('link', e.target.value)} /></label>
      <label className="f" style={{ width: 90 }}><span>العدد</span><input type="number" min={1} value={d.qty} onChange={e => up('qty', +e.target.value)} /></label></div>
    <label className="f"><span>ملاحظات / معلومات القطعة</span><textarea rows={2} value={d.notes} onChange={e => up('notes', e.target.value)} /></label>
    <div className="row"><button className="btn" style={{ flex: 1 }} onClick={save}>حفظ</button>{orig && <button className="btn danger" onClick={del}>حذف</button>}<button className="btn line" onClick={cancel}>إلغاء</button></div>
  </Sheet>;
}

export function ItemView({ id }: { id: string }) {
  const s = useS(); const i = s.items.find(x => x.id === id); if (!i) return null;
  const w = wearInfo(s, id); const hist = s.wears.filter(x => x.itemIds.includes(id)).map(x => x.date).sort().reverse().slice(0, 5);
  const tryIt = () => { const sel = selectionFromIds(s, [...[useUI.getState().sel].flatMap(x => [x.outer, x.top, x.base, x.bottom, x.shoes, ...x.acc]).filter((z): z is string => !!z), id]); ui({ sel, tab: 'studio' }); closeSheet(); };
  return <Sheet><h2>{i.name}</h2>
    <div className="card" style={{ textAlign: 'center' }}>{i.imageId ? <div style={{ maxHeight: 260, display: 'grid' }}><Img id={i.imageId} /></div> : <div className="swatch" style={{ background: i.color, width: 120, margin: 'auto' }} />}</div>
    <div className="card"><div className="row wrap"><span className="pill">{TYPES[i.type]}</span><span className="pill">{CATS[i.cat]}</span>{i.brand && <span className="pill">{i.brand}</span>}{i.price != null && <span className="pill">{i.price} درهم</span>}<span className="pill">العدد {i.qty}</span></div>
      {i.notes && <p className="muted">{i.notes}</p>}{/^https?:\/\//.test(i.link) && <a href={i.link} target="_blank" rel="noopener noreferrer" className="muted">رابط المنتج ↗</a>}
      <hr /><div className="muted">لبسته {w.count} {w.count === 1 ? 'مرة' : 'مرات'} · {w.last ? 'آخر مرة ' + fmtLong(w.last) : 'ما لبسته للحين'}</div>
      {hist.length > 0 && <div className="muted" style={{ marginTop: 6 }}>{hist.map(fmtShort).join(' · ')}</div>}</div>
    <div className="row"><button className="btn" style={{ flex: 1 }} onClick={() => openSheet({ k: 'item', id })}>تعديل</button><button className="btn ghost" onClick={tryIt}>جرّبه في الاستوديو</button><button className="btn line" onClick={closeSheet}>إغلاق</button></div></Sheet>;
}
