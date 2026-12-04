import { useState } from 'react';
import { useData, useUI, ui, openSheet, toast, ask, backendOn } from '../../store';
import { Avatar, Icon, Thumb, useS, Empty, ColorPicker, Sec } from '../common';
import { SLOTS } from '../../core/constants';
import { CatChips } from '../CatChips';
import { SetStack } from '../sheets/SetSheets';
import { applyIds, emptySelection, itemCat, selectionFromIds, selectionIds } from '../../core/selectors';
import { addLook, withDemo } from '../../core/reducers';
import { todayISO } from '../../core/dates';
import { platform } from '../../platform';
import { useT } from '../i18n';
import type { Slot } from '../../core/types';

export function Studio() {
  const [slotKind, setSlotKind] = useState<Record<string, string>>({});
  const { t, lang, slot: slotLabel } = useT(); const s = useS(); const { sel, ov, studioCat } = useUI(); const set = useData(d => d.set);
  const pick = (slot: Slot, id: string | null) => {
    platform.haptics.tap();
    const next = { ...sel, acc: [...sel.acc] };
    if (slot === 'acc') next.acc = !id ? [] : next.acc.includes(id) ? next.acc.filter(x => x !== id) : [...next.acc, id]; else next[slot] = id;
    const o = { ...ov }; delete o[slot]; ui({ sel: next, ov: o });
  };
  const save = async () => {
    const ids = selectionIds(sel); if (!ids.length) return toast(t('pickOne'));
    const name = await ask({ title: t('lookName'), input: t('lookDefault', { n: s.looks.length + 1 }), confirm: t('save') });
    if (typeof name === 'string' && name.trim()) { set(st => addLook(st, name.trim(), ids)); toast(t('lookSaved')); }
  };
  return <>
    <header className="top"><h1>{t('tab.studio')}</h1><button className="icon-btn" aria-label={t('editModel')} onClick={() => openSheet({ k: 'avatar' })}><Icon n="user" /></button></header>
    <main>
      <div className="stage"><Avatar sel={sel} ov={ov} />
        <div className="tools"><button className="icon-btn" aria-label={t('clearSel')} onClick={() => ui({ sel: emptySelection(), ov: {} })}><Icon n="reset" /></button></div></div>
      <div className="actions">
        <button className="btn" onClick={save}><Icon n="bookmark" />{t('saveLook')}</button>
        {backendOn() && <button className="btn ghost" onClick={() => { const ids = selectionIds(sel); ids.length ? openSheet({ k: 'share', what: { kind: 'look', ids, title: t('shareLookTitle') } }) : toast(t('buildFirst')); }}><Icon n="share" />{t('share')}</button>}
        <button className="btn ghost" onClick={() => { const ids = selectionIds(sel); ids.length ? openSheet({ k: 'wear', date: todayISO(), ids }) : toast(t('buildFirst')); }}><Icon n="check" />{t('wornToday')}</button></div>
      {s.looks.length > 0 && <section style={{ marginBottom: 'var(--sp-3)' }}><Sec end={s.looks.length}>{t('myLooks')}</Sec><div className="looks">{s.looks.map(l =>
        <button key={l.id} className="look" aria-label={l.name} onClick={() => ui({ sel: selectionFromIds(s, l.itemIds), ov: {} })}><span className="minilook"><Avatar sel={selectionFromIds(s, l.itemIds)} mini /></span><span>{l.name}</span></button>)}</div></section>}
      {s.sets.length > 0 && <section style={{ marginBottom: 'var(--sp-3)' }}><Sec end={s.sets.length}>{t('setsRow')}</Sec><div className="looks">{s.sets.map(x =>
        <button key={x.id} className="look set-look" onClick={() => { ui({ sel: applyIds(sel, s, x.itemIds), ov: {} }); toast(t('setApplied', { n: x.name })); }}><SetStack set={x} /><span>{x.name}</span></button>)}</div></section>}
      <CatChips value={studioCat} onChange={c => ui({ studioCat: c })} />
      {!s.items.length && <Empty icon="closet" title={t('closetEmpty')} action={<button className="btn ghost" onClick={() => { set(withDemo); toast(t('demoAdded')); }}>{t('loadDemo')}</button>}>{t('closetEmptyBody')}</Empty>}
      {SLOTS.map(slot => {
        const inSlot = s.items.filter(i => i.type === slot && (studioCat === 'all' || itemCat(s, i) === studioCat));
        const usedKinds = s.kinds.filter(k => k.type === slot && inSlot.some(i => i.kind === k.id)); const kf = usedKinds.some(k => k.id === slotKind[slot]) ? slotKind[slot] : '';
        const list = kf ? inSlot.filter(i => i.kind === kf) : inSlot;
        const cur = slot === 'acc' ? undefined : s.items.find(i => i.id === sel[slot]);
        const none = slot === 'acc' ? !sel.acc.length : !sel[slot];
        return <div className="slotrow" key={slot}><Sec end={t('pieceCount', { n: list.length })}>{slotLabel(slot)}</Sec>
          {usedKinds.length > 1 && <div className="chips" style={{ marginBottom: 'var(--sp-2)' }}><button className={'chip ' + (!kf ? 'on' : '')} aria-pressed={!kf} onClick={() => setSlotKind(m => ({ ...m, [slot]: '' }))}>{t('allKinds')}</button>{usedKinds.map(k => <button key={k.id} className={'chip ' + (kf === k.id ? 'on' : '')} aria-pressed={kf === k.id} onClick={() => setSlotKind(m => ({ ...m, [slot]: k.id }))}>{lang === 'en' && k.nameEn ? k.nameEn : k.name}</button>)}</div>}
          <div className="thumbs">
            <button aria-pressed={none} className={'th ' + (none ? 'on' : '')} onClick={() => pick(slot, null)}>{t('none')}</button>
            {list.map(i => { const on = slot === 'acc' ? sel.acc.includes(i.id) : sel[slot] === i.id; return <button key={i.id} title={i.name} aria-label={i.name} aria-pressed={on} className={'th ' + (on ? 'on' : '')} onClick={() => pick(slot, i.id)}><Thumb it={i} /></button>; })}
            <button className="th" aria-label={t('addSlot', { s: slotLabel(slot) })} onClick={() => openSheet({ k: 'item', type: slot })}><Icon n="plus" /></button></div>
          {cur && !cur.images.length && <ColorPicker scroll value={ov[slot] ?? cur.color} onPick={c => ui({ ov: { ...ov, [slot]: c } })} />}
        </div>;
      })}
    </main></>;
}
