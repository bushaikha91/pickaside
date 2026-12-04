import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { coverId } from '../core/images';
import { useData, useUI, ui, closeSheet } from '../store';
import { platform } from '../platform';
import { avatarSvg } from '../core/avatar';
import { itemMap } from '../core/selectors';
import type { Item, Overrides, Selection } from '../core/types';
import { PALETTE } from '../core/constants';
import { useT } from './i18n';

export const useS = () => useData(d => d.s);

/* ---------- الأيقونات: مجموعة خطية واحدة، 24×24، سماكة 1.5، حواف دائرية ----------
   الاتجاهية الوحيدة: chev-r / chev-l (فيزيائية، يختارها المستدعي حسب RTL). */
const P: Record<string, string> = {
  studio: '<path d="M12 9V7.7a2.1 2.1 0 1 0-2.1-2.1"/><path d="M12 9 3.4 15.1a1.4 1.4 0 0 0 .8 2.5h15.6a1.4 1.4 0 0 0 .8-2.5L12 9Z"/>',
  closet: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M12 3v18M9 11.5v2M15 11.5v2"/>',
  log: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  trips: '<rect x="4.5" y="7.5" width="15" height="12.5" rx="2.5"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M4.5 12.5h15"/>',
  stats: '<path d="M5.5 20v-8M12 20V5M18.5 20v-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20.2c.9-3.6 3.6-5.4 7.2-5.4s6.3 1.8 7.2 5.4"/>',
  more: '<circle cx="5.5" cy="12" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="18.5" cy="12" r=".9"/>',
  trash: '<path d="M4.5 6.5h15M9.5 6.5V4.8c0-.4.3-.8.8-.8h3.4c.5 0 .8.4.8.8v1.7M6.5 6.5l.8 12.2c0 .7.6 1.3 1.3 1.3h6.8c.7 0 1.3-.6 1.3-1.3l.8-12.2"/>',
  search: '<circle cx="11" cy="11" r="6.2"/><path d="m20 20-4.4-4.4"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  'chev-r': '<path d="m9.5 6 6 6-6 6"/>',
  'chev-l': '<path d="m14.5 6-6 6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  camera: '<path d="M4 8h3l1.4-2h7.2L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>',
  edit: '<path d="M5 19l1-4L16.6 4.4a1.9 1.9 0 0 1 2.7 2.7L8.7 17.7 5 19Z"/><path d="m14.8 6.2 3 3"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.5 4.5v4h4"/>',
  bookmark: '<path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-4-6 4V5.5a1 1 0 0 1 1-1Z"/>',
  alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.8v5M12 16.2v.2"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6"/>',
  box: '<path d="M4 8.2 12 4l8 4.2v7.6L12 20l-8-4.2V8.2Z"/><path d="m4 8.2 8 4.2 8-4.2M12 12.4V20"/>',
  ext: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V9a1.5 1.5 0 0 1 1.5-1.5H10"/>',
  down: '<path d="m6 9.5 6 6 6-6"/>',
  friends: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3.2 19.5c.7-3.2 3-4.9 5.8-4.9s5.1 1.7 5.8 4.9"/><path d="M16 5.4a3.3 3.3 0 0 1 0 6.2M17.6 14.8c1.8.5 3 2 3.4 4.7"/>',
  share: '<circle cx="6.5" cy="12" r="2.3"/><circle cx="17.5" cy="6.2" r="2.3"/><circle cx="17.5" cy="17.8" r="2.3"/><path d="m8.6 10.9 6.8-3.6M8.6 13.1l6.8 3.6"/>'
};
export const Icon = ({ n }: { n: string }) => <svg className="i" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: P[n] ?? '' }} />;

/* ---------- حالات التحميل والخطأ ---------- */
export const Skel = ({ w, h, r, style }: { w?: number | string; h?: number | string; r?: number | string; style?: React.CSSProperties }) =>
  <span className="skel" aria-hidden="true" style={{ width: w, height: h, borderRadius: r, ...style }} />;

export function Img({ id, alt = '' }: { id?: string; alt?: string }) {
  const { t } = useT();
  const u = platform.images.url(id); const [st, setSt] = useState<'load' | 'ok' | 'err'>('load');
  useEffect(() => setSt('load'), [u]);
  if (!u) return null;
  if (st === 'err') return <span className="img-fail" role="img" aria-label={t('imgFail')}><Icon n="box" /></span>;
  return <>{st === 'load' && <span className="skel img-skel" aria-hidden="true" />}
    <img src={u} alt={alt} decoding="async" style={st === 'load' ? { opacity: 0 } : undefined} onLoad={() => setSt('ok')} onError={() => setSt('err')} /></>;
}
export const Thumb = ({ it }: { it: Item }) => it.images.length ? <Img id={coverId(it)} /> : <i style={{ background: it.color }} />;

export function Avatar({ sel, ov, mini }: { sel: Selection; ov?: Overrides; mini?: boolean }) {
  const s = useS(); const { t } = useT();
  const html = useMemo(() => avatarSvg({ avatar: s.avatar, items: itemMap(s), selection: sel, overrides: ov, imageUrl: id => platform.images.url(id), mini }).replace('aria-label="المودل"', `aria-label="${t('avatarLabel')}"`), [s, sel, ov, mini, t]);
  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function ErrorState({ onRetry, title }: { onRetry?: () => void; title?: string }) {
  const { t } = useT();
  return <div className="state" role="alert"><div className="state-ico"><Icon n="alert" /></div>
    <h2>{title ?? t('errTitle')}</h2><p>{t('errBody')}</p>
    <div className="row" style={{ justifyContent: 'center' }}>{onRetry && <button className="btn" onClick={onRetry}>{t('retry')}</button>}
      <button className="btn line" onClick={() => location.reload()}>{t('reopen')}</button></div></div>;
}
export class Boundary extends Component<{ children: ReactNode; sheet?: boolean }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    if (!this.state.err) return this.props.children;
    const retry = () => this.setState({ err: false });
    return this.props.sheet ? <Sheet onClose={() => { closeSheet(); retry(); }}><ErrorState onRetry={retry} /></Sheet> : <ErrorState onRetry={retry} />;
  }
}

/** شاشة التحميل الأولى. إن لم تجهز البيانات خلال 8 ثوانٍ تتحول لحالة خطأ. */
export function Splash() {
  const { t } = useT(); const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), 8000); return () => clearTimeout(t); }, []);
  if (late) return <main><ErrorState title={t('errOpen')} onRetry={() => location.reload()} /></main>;
  return <div aria-busy="true" aria-label={t('loading')}>
    <header className="top"><h1>{t('appName')}</h1><Skel w={44} h={44} r="var(--r-ctl)" /></header>
    <main><Skel h="min(52dvh,440px)" r={24} style={{ display: 'block', marginBottom: 16 }} />
      <div className="row" style={{ marginBottom: 16 }}><Skel w={132} h={44} r="var(--r-ctl)" /><Skel w={120} h={44} r="var(--r-ctl)" /></div>
      <div className="row" style={{ gap: 8 }}>{[0, 1, 2, 3].map(i => <Skel key={i} w={64} h={64} r="var(--r-ctl)" />)}</div></main>
  </div>;
}

/* ---------- النوافذ ---------- */
function useEsc(fn: () => void) { useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Escape') fn(); }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, [fn]); }
function useLock() { useEffect(() => { const p = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = p; }; }, []); }

export function Sheet({ children, onClose = closeSheet }: { children: ReactNode; onClose?: () => void }) {
  const ref = useRef<HTMLDivElement>(null); useEsc(onClose); useLock();
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return <div className="sheet" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="panel" role="dialog" aria-modal="true" tabIndex={-1} ref={ref}><span className="grabber" aria-hidden="true" />{children}</div></div>;
}
export function Dialog() {
  const { t } = useT(); const d = useUI(s => s.dialog); const [v, setV] = useState('');
  useEffect(() => setV(d?.input ?? ''), [d]);
  const done = (r: string | boolean | null) => { ui({ dialog: null }); d?.resolve(r); };
  useEffect(() => { if (!d) return; const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { ui({ dialog: null }); d.resolve(null); } }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, [d]);
  if (!d) return null;
  return <div className="sheet dlg"><div className="panel" role="alertdialog" aria-modal="true" aria-label={d.title}><h2>{d.title}</h2>
    {d.input !== undefined && <input type="text" autoFocus value={v} onChange={e => setV(e.target.value)} style={{ marginBottom: 16 }} />}
    <div className="row"><button className={'btn ' + (d.danger ? 'danger' : '')} style={{ flex: 1 }} onClick={() => done(d.input !== undefined ? v : true)}>{d.confirm}</button>
      <button className="btn line" onClick={() => done(null)}>{t('cancel')}</button></div></div></div>;
}
export const Toast = () => { const t = useUI(s => s.toast); return t ? <div className="toast" role="status" aria-live="polite">{t}</div> : null; };

export function ColorPicker({ value, onPick, scroll }: { value: string; onPick: (c: string) => void; scroll?: boolean }) {
  return <div className={'colors' + (scroll ? ' scroll' : '')}>{PALETTE.map(c => <button key={c} aria-label={c} aria-pressed={value === c} className={value === c ? 'on' : ''} onClick={() => onPick(c)}><i style={{ background: c }} /></button>)}</div>;
}

/** حالة فارغة: جملة هادئة وزر واحد */
export const Empty = ({ icon = 'closet', title, children, action }: { icon?: string; title?: string; children?: ReactNode; action?: ReactNode }) =>
  <div className="empty"><div className="state-ico"><Icon n={icon} /></div>{title && <h2>{title}</h2>}{children && <p>{children}</p>}{action}</div>;

/** عنوان قسم بخط معدني رفيع */
export const Sec = ({ children, end }: { children: ReactNode; end?: ReactNode }) => <div className="sec"><span>{children}</span>{end && <small>{end}</small>}</div>;
