import { useState } from 'react';
import { toast } from '../store';
import { Icon, Img, Skel } from './common';
import { platform } from '../platform';
import { addImage, removeImage, setCover, updateImage } from '../core/images';
import { MAX_IMAGES_PER_ITEM } from '../core/constants';
import type { ItemImage } from '../core/types';
import { useT } from './i18n';

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const PRESETS = ['lblFront', 'lblBack', 'lblSide', 'lblDetail', 'lblModel'];

/** معرض صور المنتج للتحرير: عدة صور من زوايا/جهات مختلفة، والأولى هي الغلاف */
export function GalleryEditor({ value, onChange, onCreated, onLink }: { value: ItemImage[]; onChange: (v: ItemImage[]) => void; onCreated: (id: string) => void; onLink: (u: string) => void }) {
  const { t } = useT(); const [sel, setSel] = useState(0); const [url, setUrl] = useState(''); const [enh, setEnh] = useState(true); const [busy, setBusy] = useState(false);
  const cur = value[Math.min(sel, value.length - 1)];
  const add = async (blob: Blob | null, source?: string) => {
    if (!blob) return;
    if (value.length >= MAX_IMAGES_PER_ITEM) return toast(t('maxImgs', { n: MAX_IMAGES_PER_ITEM }));
    setBusy(true);
    try {
      const out = enh ? await platform.enhancer.enhance(blob, { removeBackground: true }).catch(() => blob) : blob;
      const id = await platform.images.put(out); onCreated(id);
      onChange(addImage(value, { id, ...(source ? { source } : {}) })); setSel(value.length);
    } finally { setBusy(false); }
  };
  const fetchUrl = async () => {
    const u = url.trim(); if (!u) return toast(t('pasteUrl')); onLink(u);
    const b = await platform.fetchImage(u); if (b) { await add(b, host(u)); setUrl(''); } else toast(t('blocked'));
  };
  const patch = (p: Partial<Omit<ItemImage, 'id'>>) => cur && onChange(updateImage(value, cur.id, p));
  return <div className="card"><h3>{t('galleryTitle')} <span className="muted">· {value.length}/{MAX_IMAGES_PER_ITEM}</span></h3>
    <div className="row wrap"><button className="btn ghost sm" disabled={busy} onClick={async () => add(await platform.media.pick('any'), t('mine'))}><Icon n="camera" />{t('uploadShoot')}</button>
      <button className="btn sm line" disabled={busy} onClick={fetchUrl}><Icon n="link" />{t('fetchUrlBtn')}</button></div>
    <input type="url" aria-label={t('imgUrlLabel')} placeholder={t('imgUrlPh')} value={url} onChange={e => setUrl(e.target.value)} style={{ marginTop: 'var(--sp-3)' }} />
    <label className="check" style={{ marginTop: 'var(--sp-1)' }}><input type="checkbox" checked={enh} onChange={e => setEnh(e.target.checked)} /><span className="muted">{t('enhance')}</span></label>
    {busy && <div className="preview has" aria-live="polite"><Skel w="100%" h={140} r={0} /><span className="muted" style={{ position: 'absolute' }}>{t('enhancing')}</span></div>}
    {value.length > 0 && <>
      <div className="thumbs gal-strip" role="list">{value.map((im, ix) => <button key={im.id} role="listitem" className={'th ' + (cur?.id === im.id ? 'on' : '')} aria-label={t('imgN', { n: ix + 1 })} onClick={() => setSel(ix)}><Img id={im.id} />{ix === 0 && <span className="cover-tag">{t('coverBadge')}</span>}</button>)}</div>
      {cur && !busy && <div className="gal-edit">
        <div className="preview has"><div className="img-wrap"><Img id={cur.id} /></div></div>
        <label className="f"><span>{t('imgLabelLbl')}</span><input type="text" value={cur.label ?? ''} maxLength={30} onChange={e => patch({ label: e.target.value })} /></label>
        <div className="chips" style={{ marginTop: 'calc(-1 * var(--sp-2))' }}>{PRESETS.map(k => <button key={k} type="button" className={'chip ' + (cur.label === t(k) ? 'on' : '')} onClick={() => patch({ label: t(k) })}>{t(k)}</button>)}</div>
        <label className="f"><span>{t('imgSourceLbl')}</span><input type="text" value={cur.source ?? ''} maxLength={60} placeholder={t('imgSourcePh')} onChange={e => patch({ source: e.target.value })} /></label>
        <div className="row wrap">{value[0].id !== cur.id && <button className="btn sm ghost" onClick={() => { onChange(setCover(value, cur.id)); setSel(0); }}>{t('makeCover')}</button>}
          <button className="btn sm danger" onClick={() => { onChange(removeImage(value, cur.id)); setSel(0); }}><Icon n="trash" />{t('removeImg')}</button></div></div>}</>}
  </div>;
}

/** عرض المعرض: صورة كبيرة + شريط مصغرات + وصف الزاوية والجهة */
export function GalleryView({ images, alt, fallback }: { images: ItemImage[]; alt: string; fallback: string }) {
  const { t } = useT(); const [sel, setSel] = useState(0); const cur = images[Math.min(sel, images.length - 1)];
  if (!cur) return <div className="preview has" style={{ marginTop: 0, marginBottom: 'var(--sp-3)', minHeight: 200 }}><div className="swatch" style={{ background: fallback, width: 120 }} /></div>;
  return <div style={{ marginBottom: 'var(--sp-3)' }}>
    <div className="preview has" style={{ marginTop: 0, minHeight: 200 }}><div className="img-wrap" style={{ maxHeight: 260 }}><Img id={cur.id} alt={cur.label ? `${alt} — ${cur.label}` : alt} /></div></div>
    {(cur.label || cur.source) && <p className="muted gal-cap">{[cur.label, cur.source].filter(Boolean).join(' · ')}</p>}
    {images.length > 1 && <div className="thumbs gal-strip">{images.map((im, ix) => <button key={im.id} className={'th ' + (cur.id === im.id ? 'on' : '')} aria-pressed={cur.id === im.id} aria-label={t('imgN', { n: ix + 1 })} onClick={() => setSel(ix)}><Img id={im.id} /></button>)}</div>}</div>;
}
