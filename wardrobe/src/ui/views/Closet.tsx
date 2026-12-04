import { useUI, ui, openSheet } from '../../store';
import { Icon, Img, useS, Empty } from '../common';
import { coverId } from '../../core/images';
import { itemCat, wearInfo } from '../../core/selectors';
import { CatChips } from '../CatChips';
import { SetStack } from '../sheets/SetSheets';
import { useT } from '../i18n';

export function Closet() {
  const { t, cat } = useT(); const s = useS(); const { closetCat, closetQ, closetView } = useUI();
  const list = s.items.filter(i => (closetCat === 'all' || itemCat(s, i) === closetCat) && (!closetQ || (i.name + i.brand).toLowerCase().includes(closetQ.toLowerCase())));
  const add = () => closetView === 'sets' ? openSheet({ k: 'set' }) : openSheet({ k: 'item' });
  return <><header className="top"><h1>{t('appName')}</h1><button className="icon-btn" aria-label={closetView === 'sets' ? t('addSet') : t('addPiece')} onClick={add}><Icon n="plus" /></button></header>
    <main>
      <div className="seg view-seg" role="group" aria-label={t('tab.closet')}>{(['items', 'sets'] as const).map(v => <button key={v} aria-pressed={closetView === v} className={'chip ' + (closetView === v ? 'on' : '')} onClick={() => ui({ closetView: v })}>{t(v === 'items' ? 'viewItems' : 'viewSets')}<b>{v === 'items' ? s.items.length : s.sets.length}</b></button>)}</div>
      {closetView === 'sets' ? (s.sets.length ? <div className="grid">{s.sets.map(x => <button key={x.id} className="item set-card" onClick={() => openSheet({ k: 'setView', id: x.id })}>
        <div className="ph"><SetStack set={x} /></div><div className="meta"><b>{x.name}</b><small>{t('pieceCount', { n: x.itemIds.length })}{x.cat ? ' · ' + cat(x.cat) : ''}</small></div></button>)}</div>
        : <Empty icon="box" title={t('noSets')} action={<button className="btn" onClick={add}>{t('addSet')}</button>}>{t('noSetsBody')}</Empty>) : <>
      <div className="search"><Icon n="search" /><input type="text" aria-label={t('search')} placeholder={t('searchPh')} value={closetQ} onChange={e => ui({ closetQ: e.target.value })} /></div>
      <CatChips value={closetCat} onChange={c => ui({ closetCat: c })} counts />
      <button className="link-btn" style={{ margin: '0 0 var(--sp-3)' }} onClick={() => openSheet({ k: 'kinds' })}>{t('manageKinds')}</button>
      {list.length ? <div className="grid">{list.map(i => { const w = wearInfo(s, i.id); return <button key={i.id} className="item" onClick={() => openSheet({ k: 'itemView', id: i.id })}>
        <div className="ph">{i.images.length ? <Img id={coverId(i)} /> : <div className="swatch" style={{ background: i.color }} />}{i.qty > 1 && <span className="badge">×{i.qty}</span>}</div>
        <div className="meta"><b>{i.name}</b><small>{cat(itemCat(s, i))} · {t('wornInfo', { n: w.count })}</small></div></button>; })}</div>
        : closetQ || closetCat !== 'all'
          ? <Empty icon="search" title={t('noMatch')} action={<button className="btn ghost" onClick={() => ui({ closetQ: '', closetCat: 'all' })}>{t('clearSearch')}</button>}>{t('noMatchBody')}</Empty>
          : <Empty icon="closet" title={t('closetEmpty')} action={<button className="btn" onClick={add}>{t('addPiece')}</button>}>{t('firstPieceBody')}</Empty>}
    </>}</main></>;
}
