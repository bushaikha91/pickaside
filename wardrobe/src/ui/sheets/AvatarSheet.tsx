import { useData, useUI, closeSheet } from '../../store';
import { Avatar, Sheet, useS } from '../common';
import { BUILDS, HAIRS, HAIR_COLORS, SKINS } from '../../core/constants';
import { setAvatar } from '../../core/reducers';
import type { Avatar as A } from '../../core/types';

export function AvatarSheet() {
  const s = useS(); const set = useData(d => d.set); const { sel, ov } = useUI(); const a = s.avatar;
  const opts = <K extends 'build' | 'hair'>(k: K, o: Record<string, string>) => Object.entries(o).map(([v, l]) => <button key={v} className={'chip ' + (a[k] === v ? 'on' : '')} onClick={() => set(st => setAvatar(st, { [k]: v } as Partial<A>))}>{l}</button>);
  const sw = (k: 'skin' | 'hairColor', arr: string[]) => <div className="colors">{arr.map(c => <button key={c} aria-label={c} className={a[k] === c ? 'on' : ''} style={{ background: c }} onClick={() => set(st => setAvatar(st, { [k]: c } as Partial<A>))} />)}</div>;
  return <Sheet><h2>مودلي</h2><div className="stage" style={{ marginBottom: 14 }}><Avatar sel={sel} ov={ov} /></div>
    <label className="f"><span>لون البشرة</span>{sw('skin', SKINS)}</label>
    <label className="f"><span>الجسم</span><div className="chips">{opts('build', BUILDS)}</div></label>
    <label className="f"><span>الشعر</span><div className="chips">{opts('hair', HAIRS)}</div></label>
    <label className="f"><span>لون الشعر</span>{sw('hairColor', HAIR_COLORS)}</label>
    <button className="btn block" onClick={closeSheet}>تم</button></Sheet>;
}
