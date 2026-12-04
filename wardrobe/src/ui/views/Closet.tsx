import { useUI, ui, openSheet } from '../../store';
import { Icon, Img, useS, Empty } from '../common';
import { CATS } from '../../core/constants';
import type { Category } from '../../core/types';
import { totalPieces, wearInfo } from '../../core/selectors';

export function Closet() {
  const s = useS(); const { closetCat, closetQ } = useUI();
  const list = s.items.filter(i => (closetCat === 'all' || i.cat === closetCat) && (!closetQ || (i.name + i.brand).toLowerCase().includes(closetQ.toLowerCase())));
  const add = () => openSheet({ k: 'item' });
  return <><header className="top"><h1>خزانتي</h1><button className="icon-btn" aria-label="إضافة قطعة" onClick={add}><Icon n="plus" /></button></header>
    <main>
      <div className="search"><Icon n="search" /><input type="text" aria-label="بحث" placeholder="ابحث بالاسم أو الماركة" value={closetQ} onChange={e => ui({ closetQ: e.target.value })} /></div>
      <div className="chips" role="group" aria-label="التصنيف">{(['all', ...Object.keys(CATS)] as ('all' | Category)[]).map(c => <button key={c} aria-pressed={closetCat === c} className={'chip ' + (closetCat === c ? 'on' : '')} onClick={() => ui({ closetCat: c })}>{c === 'all' ? 'الكل' : CATS[c]}<b>{totalPieces(s, c === 'all' ? undefined : c)}</b></button>)}</div>
      {list.length ? <div className="grid">{list.map(i => { const w = wearInfo(s, i.id); return <button key={i.id} className="item" onClick={() => openSheet({ k: 'itemView', id: i.id })}>
        <div className="ph">{i.imageId ? <Img id={i.imageId} /> : <div className="swatch" style={{ background: i.color }} />}{i.qty > 1 && <span className="badge">×{i.qty}</span>}</div>
        <div className="meta"><b>{i.name}</b><small>{CATS[i.cat]} · لبسته {w.count} {w.count === 1 ? 'مرة' : 'مرات'}</small></div></button>; })}</div>
        : closetQ || closetCat !== 'all'
          ? <Empty icon="search" title="ما لقينا شي" action={<button className="btn ghost" onClick={() => ui({ closetQ: '', closetCat: 'all' })}>مسح البحث</button>}>جرّب كلمة ثانية أو تصنيفاً آخر.</Empty>
          : <Empty icon="closet" title="خزانتك فاضية" action={<button className="btn" onClick={add}>إضافة قطعة</button>}>ابدأ بأول قطعة، وبعدها ركّبها في الاستوديو.</Empty>}
    </main></>;
}
