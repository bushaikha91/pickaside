import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useData, useUI, ui, closeSheet } from '../store';
import { platform } from '../platform';
import { avatarSvg } from '../core/avatar';
import { itemMap } from '../core/selectors';
import type { Item, Overrides, Selection } from '../core/types';
import { PALETTE } from '../core/constants';

export const useS = () => useData(d => d.s);
const P: Record<string, string> = {
  studio: '<path d="M12 3a2.5 2.5 0 1 1 1.8 2.4L12 7l8.5 6.2a1.6 1.6 0 0 1-.9 2.9H4.4a1.6 1.6 0 0 1-.9-2.9L12 7"/>',
  closet: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18M9 11v2M15 11v2"/>',
  log: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4"/>',
  trips: '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M5 12h14"/>',
  stats: '<path d="M5 20V10M12 20V4M19 20v-7"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  trash: '<path d="M5 6h14M9 6V4h6v2M7 6l1 14h8l1-14"/>'
};
export const Icon = ({ n }: { n: string }) => <svg className="i" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: P[n] }} />;

export function Img({ id, alt = '' }: { id?: string; alt?: string }) { const u = platform.images.url(id); return u ? <img src={u} alt={alt} /> : null; }
export const Thumb = ({ it }: { it: Item }) => it.imageId ? <Img id={it.imageId} /> : <i style={{ background: it.color }} />;

export function Avatar({ sel, ov, mini }: { sel: Selection; ov?: Overrides; mini?: boolean }) {
  const s = useS();
  const html = useMemo(() => avatarSvg({ avatar: s.avatar, items: itemMap(s), selection: sel, overrides: ov, imageUrl: id => platform.images.url(id), mini }), [s, sel, ov, mini]);
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Sheet({ children, onClose = closeSheet }: { children: ReactNode; onClose?: () => void }) {
  return <div className="sheet" onClick={e => { if (e.target === e.currentTarget) onClose(); }}><div className="panel">{children}</div></div>;
}
export function Dialog() {
  const d = useUI(s => s.dialog); const [v, setV] = useState('');
  useEffect(() => setV(d?.input ?? ''), [d]);
  if (!d) return null;
  const done = (r: string | boolean | null) => { ui({ dialog: null }); d.resolve(r); };
  return <div className="sheet dlg"><div className="panel"><h2>{d.title}</h2>
    {d.input !== undefined && <input type="text" autoFocus value={v} onChange={e => setV(e.target.value)} style={{ marginBottom: 14 }} />}
    <div className="row"><button className={'btn ' + (d.danger ? 'danger' : '')} style={{ flex: 1 }} onClick={() => done(d.input !== undefined ? v : true)}>{d.confirm}</button>
      <button className="btn line" onClick={() => done(null)}>إلغاء</button></div></div></div>;
}
export const Toast = () => { const t = useUI(s => s.toast); return t ? <div className="toast" role="status">{t}</div> : null; };

export function ColorPicker({ value, onPick }: { value: string; onPick: (c: string) => void }) {
  return <div className="colors">{PALETTE.map(c => <button key={c} aria-label={c} className={value === c ? 'on' : ''} style={{ background: c }} onClick={() => onPick(c)} />)}</div>;
}
export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;
