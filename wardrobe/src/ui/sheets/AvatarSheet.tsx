import { useData, useUI, closeSheet } from '../../store';
import { Avatar, Sheet, useS } from '../common';
import { HAIR_COLORS, SKINS } from '../../core/constants';
import { setAvatar, setGender } from '../../core/reducers';
import { useT } from '../i18n';
import type { Avatar as A } from '../../core/types';

export function AvatarSheet() {
  const { t, list } = useT(); const s = useS(); const set = useData(d => d.set); const { sel, ov } = useUI(); const a = s.avatar;
  const opts = <K extends 'build' | 'hair'>(k: K, o: Record<string, string>) => Object.entries(o).map(([v, l]) => <button key={v} aria-pressed={a[k] === v} className={'chip ' + (a[k] === v ? 'on' : '')} onClick={() => set(st => setAvatar(st, { [k]: v } as Partial<A>))}>{l}</button>);
  const sw = (k: 'skin' | 'hairColor', arr: string[]) => <div className="colors">{arr.map(c => <button key={c} aria-label={c} aria-pressed={a[k] === c} className={a[k] === c ? 'on' : ''} onClick={() => set(st => setAvatar(st, { [k]: c } as Partial<A>))}><i style={{ background: c }} /></button>)}</div>;
  const lbl = (txt: string, mb = 6) => <span style={{ display: 'block', marginBottom: mb, fontSize: 'var(--fs-14)' }}>{txt}</span>;
  return <Sheet><h2>{t('myModel')}</h2><div className="stage" style={{ marginBottom: 14 }}><Avatar sel={sel} ov={ov} /></div>
    <div className="f" style={{ marginBottom: 'var(--sp-3)' }}>{lbl(t('genderLbl'))}<div className="chips">{(['male', 'female'] as const).map(g => <button key={g} aria-pressed={a.gender === g} className={'chip ' + (a.gender === g ? 'on' : '')} onClick={() => set(st => setGender(st, g))}>{t(g)}</button>)}</div></div>
    <div className="f" style={{ marginBottom: 'var(--sp-3)' }}>{lbl(t('skin'))}{sw('skin', SKINS)}</div>
    <div className="f">{lbl(t('build'))}<div className="chips">{opts('build', list('build'))}</div></div>
    <div className="f">{lbl(t('hair'))}<div className="chips">{opts('hair', list('hairStyle'))}</div></div>
    <div className="f" style={{ marginBottom: 'var(--sp-4)' }}>{lbl(t('hairColor'))}{sw('hairColor', HAIR_COLORS)}</div>
    <button className="btn block" onClick={closeSheet}>{t('done')}</button></Sheet>;
}
