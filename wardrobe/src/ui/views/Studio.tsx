import { useData, useUI, ui, openSheet, toast, ask } from '../../store';
import { Avatar, Icon, Thumb, useS, Empty, ColorPicker } from '../common';
import { CATS, SLOTS, SLOT_LABEL } from '../../core/constants';
import { emptySelection, selectionFromIds, selectionIds } from '../../core/selectors';
import { addLook, demoItems } from '../../core/reducers';
import { todayISO } from '../../core/dates';
import { platform } from '../../platform';
import type { Slot } from '../../core/types';

export function Studio() {
  const s = useS(); const { sel, ov, studioCat } = useUI(); const set = useData(d => d.set);
  const pick = (slot: Slot, id: string | null) => {
    platform.haptics.tap();
    const next = { ...sel, acc: [...sel.acc] };
    if (slot === 'acc') next.acc = !id ? [] : next.acc.includes(id) ? next.acc.filter(x => x !== id) : [...next.acc, id]; else next[slot] = id;
    const o = { ...ov }; delete o[slot]; ui({ sel: next, ov: o });
  };
  const save = async () => {
    const ids = selectionIds(sel); if (!ids.length) return toast('اختر قطعة واحدة على الأقل');
    const name = await ask({ title: 'اسم اللوك', input: `لوك ${s.looks.length + 1}`, confirm: 'حفظ' });
    if (typeof name === 'string' && name.trim()) { set(st => addLook(st, name.trim(), ids)); toast('تم حفظ اللوك'); }
  };
  return <>
    <header className="top"><h1>الاستوديو</h1><button className="icon-btn" aria-label="تعديل المودل" onClick={() => openSheet({ k: 'avatar' })}><Icon n="user" /></button></header>
    <main>
      <div className="stage"><Avatar sel={sel} ov={ov} />
        <div className="tools"><button className="icon-btn" aria-label="مسح" onClick={() => ui({ sel: emptySelection(), ov: {} })}><Icon n="trash" /></button></div></div>
      <div className="row wrap" style={{ margin: '12px 0' }}>
        <button className="btn" onClick={save}>حفظ اللوك</button>
        <button className="btn ghost" onClick={() => { const ids = selectionIds(sel); ids.length ? openSheet({ k: 'wear', date: todayISO(), ids }) : toast('ركّب لوك أولاً'); }}>لبسته اليوم</button></div>
      {s.looks.length > 0 && <div className="card"><h3>لوكاتي المحفوظة</h3><div className="thumbs">{s.looks.map(l =>
        <button key={l.id} className="minilook" style={{ width: 62, height: 106 }} aria-label={l.name} onClick={() => ui({ sel: selectionFromIds(s, l.itemIds), ov: {} })}><Avatar sel={selectionFromIds(s, l.itemIds)} mini /></button>)}</div></div>}
      <div className="chips">{['all', ...Object.keys(CATS)].map(c => <button key={c} className={'chip ' + (studioCat === c ? 'on' : '')} onClick={() => ui({ studioCat: c })}>{c === 'all' ? 'الكل' : CATS[c as keyof typeof CATS]}</button>)}</div>
      {!s.items.length && <Empty>خزانتك فاضية.<br />أضف قطعك من تبويب «الخزانة»، أو حمّل بيانات تجريبية لتجرب التطبيق.<br /><br /><button className="btn ghost" onClick={() => { set(st => ({ ...st, items: [...st.items, ...demoItems()] })); toast('تمت إضافة بيانات تجريبية'); }}>تحميل بيانات تجريبية</button></Empty>}
      {SLOTS.map(slot => {
        const list = s.items.filter(i => i.type === slot && (studioCat === 'all' || i.cat === studioCat));
        const cur = slot === 'acc' ? undefined : s.items.find(i => i.id === sel[slot]);
        return <div className="slotrow" key={slot}><h4><span>{SLOT_LABEL[slot]}</span><span>{list.length} قطعة</span></h4>
          <div className="thumbs">
            <button className={'th ' + ((slot === 'acc' ? !sel.acc.length : !sel[slot]) ? 'on' : '')} onClick={() => pick(slot, null)}>بدون</button>
            {list.map(i => <button key={i.id} title={i.name} aria-label={i.name} className={'th ' + ((slot === 'acc' ? sel.acc.includes(i.id) : sel[slot] === i.id) ? 'on' : '')} onClick={() => pick(slot, i.id)}><Thumb it={i} /></button>)}
            <button className="th" aria-label="إضافة" onClick={() => openSheet({ k: 'item', type: slot })}><Icon n="plus" /></button></div>
          {cur && !cur.imageId && <div style={{ margin: '2px 0 8px' }}><ColorPicker value={ov[slot] ?? cur.color} onPick={c => ui({ ov: { ...ov, [slot]: c } })} /></div>}
        </div>;
      })}
    </main></>;
}
