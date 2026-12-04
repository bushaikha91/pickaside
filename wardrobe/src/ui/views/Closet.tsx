import { useUI, ui, openSheet } from '../../store';
import { Icon, Img, useS, Empty } from '../common';
import { itemCat, wearInfo } from '../../core/selectors';
import { CatChips } from '../CatChips';
import { useT } from '../i18n';

export function Closet() {
  const { t, cat } = useT(); const s = useS(); const { closetCat, closetQ } = useUI();
  const list = s.items.filter(i => (closetCat === 'all' || itemCat(s, i) === closetCat) && (!closetQ || (i.name + i.brand).toLowerCase().includes(closetQ.toLowerCase())));
  const add = () => openSheet({ k: 'item' });
  return <><header className="top"><h1>{t('appName')}</h1><button className="icon-btn" aria-label={t('addPiece')} onClick={add}><Icon n="plus" /></button></header>
    <main>
      <div className="search"><Icon n="search" /><input type="text" aria-label={t('search')} placeholder={t('searchPh')} value={closetQ} onChange={e => ui({ closetQ: e.target.value })} /></div>
      <CatChips value={closetCat} onChange={c => ui({ closetCat: c })} counts />
      {list.length ? <div className="grid">{list.map(i => { const w = wearInfo(s, i.id); return <button key={i.id} className="item" onClick={() => openSheet({ k: 'itemView', id: i.id })}>
        <div className="ph">{i.imageId ? <Img id={i.imageId} /> : <div className="swatch" style={{ background: i.color }} />}{i.qty > 1 && <span className="badge">×{i.qty}</span>}</div>
        <div className="meta"><b>{i.name}</b><small>{cat(itemCat(s, i))} · {t('wornInfo', { n: w.count })}</small></div></button>; })}</div>
        : closetQ || closetCat !== 'all'
          ? <Empty icon="search" title={t('noMatch')} action={<button className="btn ghost" onClick={() => ui({ closetQ: '', closetCat: 'all' })}>{t('clearSearch')}</button>}>{t('noMatchBody')}</Empty>
          : <Empty icon="closet" title={t('closetEmpty')} action={<button className="btn" onClick={add}>{t('addPiece')}</button>}>{t('firstPieceBody')}</Empty>}
    </main></>;
}
