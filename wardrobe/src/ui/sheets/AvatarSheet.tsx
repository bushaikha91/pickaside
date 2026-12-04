import { useData, useUI, closeSheet } from '../../store';
import { Avatar, Sheet, useS } from '../common';
import { BUILDS, HAIRS, HAIR_COLORS, SKINS } from '../../core/constants';
import { setAvatar } from '../../core/reducers';
import type { Avatar as A } from '../../core/types';

export function AvatarSheet() {
  const s = useS(); const set = useData(d => d.set); const { sel, ov } = useUI(); const a = s.avatar;
  const opts = <K extends 'build' | 'hair'>(k: K, o: Record<string, string>) => Object.entries(o).map(([v, l]) => <button key={v} aria-pressed={a[k] === v} className={'chip ' + (a[k] === v ? 'on' : '')} onClick={() => set(st => setAvatar(st, { [k]: v } as Partial<A>))}>{l}</button>);
  const sw = (k: 'skin' | 'hairColor', arr: string[]) => <div className="colors">{arr.map(c => <button key={c} aria-label={c} aria-pressed={a[k] === c} className={a[k] === c ? 'on' : ''} onClick={() => set(st => setAvatar(st, { [k]: c } as Partial<A>))}><i style={{ background: c }} /></button>)}</div>;
  return <Sheet><h2>مودلي</h2><div className="stage" style={{ marginBottom: 14 }}><Avatar sel={sel} ov={ov} /></div>
    <div className="f" style={{ marginBottom: 'var(--sp-3)' }}><span style={{ display: 'block', marginBottom: 6, fontSize: 'var(--fs-14)' }}>لون البشرة</span>{sw('skin', SKINS)}</div>
    <div className="f"><span style={{ display: 'block', marginBottom: 6, fontSize: 'var(--fs-14)' }}>الجسم</span><div className="chips">{opts('build', BUILDS)}</div></div>
    <div className="f"><span style={{ display: 'block', marginBottom: 6, fontSize: 'var(--fs-14)' }}>الشعر</span><div className="chips">{opts('hair', HAIRS)}</div></div>
    <div className="f" style={{ marginBottom: 'var(--sp-4)' }}><span style={{ display: 'block', marginBottom: 6, fontSize: 'var(--fs-14)' }}>لون الشعر</span>{sw('hairColor', HAIR_COLORS)}</div>
    <button className="btn block" onClick={closeSheet}>تم</button></Sheet>;
}
