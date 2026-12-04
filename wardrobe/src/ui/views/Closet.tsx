import { useUI, ui, openSheet } from '../../store';
import { Icon, Img, useS, Empty } from '../common';
import { CATS } from '../../core/constants';
import type { Category } from '../../core/types';
import { totalPieces, wearInfo } from '../../core/selectors';

export function Closet() {
  const s = useS(); const { closetCat, closetQ } = useUI();
  const list = s.items.filter(i => (closetCat === 'all' || i.cat === closetCat) && (!closetQ || (i.name + i.brand).toLowerCase().includes(closetQ.toLowerCase())));
  return <><header className="top"><h1>خزانتي</h1><button className="icon-btn" aria-label="إضافة قطعة" onClick={() => openSheet({ k: 'item' })}><Icon n="plus" /></button></header>
    <main>
      <input type="text" placeholder="ابحث بالاسم أو الماركة" value={closetQ} onChange={e => ui({ closetQ: e.target.value })} style={{ marginBottom: 10 }} />
      <div className="chips">{(['all', ...Object.keys(CATS)] as ('all' | Category)[]).map(c => <button key={c} className={'chip ' + (closetCat === c ? 'on' : '')} onClick={() => ui({ closetCat: c })}>{c === 'all' ? 'الكل' : CATS[c]}<b>{totalPieces(s, c === 'all' ? undefined : c)}</b></button>)}</div>
      {list.length ? <div className="grid">{list.map(i => { const w = wearInfo(s, i.id); return <button key={i.id} className="item" onClick={() => openSheet({ k: 'itemView', id: i.id })}>
        <div className="ph">{i.imageId ? <Img id={i.imageId} /> : <div className="swatch" style={{ background: i.color }} />}{i.qty > 1 && <span className="badge">×{i.qty}</span>}</div>
        <div className="meta"><b>{i.name}</b><small>{CATS[i.cat]} · لبسته {w.count} {w.count === 1 ? 'مرة' : 'مرات'}</small></div></button>; })}</div>
        : <Empty>ما في قطع هنا.<br /><button className="btn ghost" style={{ marginTop: 10 }} onClick={() => openSheet({ k: 'item' })}>إضافة قطعة</button></Empty>}
    </main></>;
}
