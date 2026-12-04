import { useState } from 'react';
import { useData, closeSheet } from '../../store';
import { Icon, Sheet, useS } from '../common';
import { MAX_CATEGORY_NAME } from '../../core/constants';
import { moveCategory } from '../../core/reducers';
import { categoryTotals, hasUncategorized, totalPieces } from '../../core/selectors';
import { createCategory, removeCategory, renameCat } from '../catActions';
import { useT } from '../i18n';

export function CategorySheet() {
  const { t, lang } = useT(); const s = useS(); const set = useData(d => d.set); const [name, setName] = useState('');
  const add = () => { if (createCategory(name) !== null) setName(''); };
  const uncat = totalPieces(s, '');
  return <Sheet><h2>{t('catsTitle')}</h2><p className="muted" style={{ marginTop: 0 }}>{t('catsHint')}</p>
    <form className="cat-add" onSubmit={e => { e.preventDefault(); add(); }}>
      <input type="text" aria-label={t('newCatPh')} placeholder={t('newCatPh')} maxLength={MAX_CATEGORY_NAME} value={name} onChange={e => setName(e.target.value)} />
      <button type="submit" className="btn"><Icon n="plus" />{t('addCat')}</button></form>
    <div className="card cat-list">
      {s.categories.length === 0 && <p className="empty-inline">{t('noCats')}</p>}
      {s.categories.map((c, ix) => <div className="cat-row" key={c.id}>
        <input type="text" aria-label={t('catRename')} maxLength={MAX_CATEGORY_NAME} key={c.name + (lang === 'en' ? c.nameEn : '')} defaultValue={lang === 'en' && c.nameEn ? c.nameEn : c.name}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          onBlur={e => { const v = e.target.value.trim(), cur = lang === 'en' && c.nameEn ? c.nameEn : c.name; if (v === cur) return; if (!renameCat(c.id, v)) e.target.value = cur; }} />
        <span className="pill">{categoryTotals(s, c.id).kinds}</span>
        <button className="icon-btn sm" aria-label={t('catUp')} disabled={ix === 0} onClick={() => set(st => moveCategory(st, c.id, -1))}><span aria-hidden="true" style={{ transform: 'rotate(180deg)', display: 'grid' }}><Icon n="down" /></span></button>
        <button className="icon-btn sm" aria-label={t('catDown')} disabled={ix === s.categories.length - 1} onClick={() => set(st => moveCategory(st, c.id, 1))}><Icon n="down" /></button>
        <button className="icon-btn sm danger" aria-label={`${t('catDelete')}: ${c.name}`} onClick={() => void removeCategory(c.id)}><Icon n="trash" /></button></div>)}
      {hasUncategorized(s) && <p className="muted" style={{ margin: 'var(--sp-3) 0 0' }}>{t('uncatCount', { n: uncat })}</p>}</div>
    <button className="btn block" onClick={closeSheet}>{t('done')}</button></Sheet>;
}
