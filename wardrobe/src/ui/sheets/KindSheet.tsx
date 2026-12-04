import { useState } from 'react';
import { closeSheet } from '../../store';
import { Icon, Sheet, useS } from '../common';
import { MAX_KIND_NAME, kindCount } from '../../core/kinds';
import type { ItemType } from '../../core/types';
import { createKind, removeKind, renameKindUi } from '../kindActions';
import { useT } from '../i18n';

const SLOTS_ORDER: ItemType[] = ['shoes', 'top', 'bottom', 'outer', 'base', 'acc', 'under'];
function Group({ type }: { type: ItemType }) {
  const { t, lang, type: typeLabel } = useT(); const s = useS(); const [name, setName] = useState('');
  const list = s.kinds.filter(k => k.type === type);
  return <div className="card cat-list"><h3 style={{ marginTop: 0 }}>{typeLabel(type)}</h3>
    {list.length === 0 && <p className="empty-inline">{t('noKinds')}</p>}
    {list.map(k => <div className="cat-row" key={k.id}>
      <input type="text" aria-label={t('catRename')} maxLength={MAX_KIND_NAME} key={k.name + (k.nameEn ?? '') + lang} defaultValue={lang === 'en' && k.nameEn ? k.nameEn : k.name}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        onBlur={e => { const v = e.target.value.trim(), cur = lang === 'en' && k.nameEn ? k.nameEn : k.name; if (v === cur) return; if (!renameKindUi(k.id, v)) e.target.value = cur; }} />
      {k.only && <span className="pill">{t(k.only)}</span>}<span className="pill">{kindCount(s, k.id)}</span>
      <button className="icon-btn sm danger" aria-label={`${t('catDelete')}: ${k.name}`} onClick={() => void removeKind(k.id)}><Icon n="trash" /></button></div>)}
    <form className="cat-add" onSubmit={e => { e.preventDefault(); if (createKind(name, type) !== null) setName(''); }}>
      <input type="text" aria-label={t('newKindPh')} placeholder={t('newKindPh')} maxLength={MAX_KIND_NAME} value={name} onChange={e => setName(e.target.value)} />
      <button type="submit" className="btn"><Icon n="plus" />{t('addKind')}</button></form></div>;
}
export function KindSheet() {
  const { t } = useT();
  return <Sheet><h2>{t('kindsTitle')}</h2><p className="muted" style={{ marginTop: 0 }}>{t('kindsHint')}</p>
    {SLOTS_ORDER.map(ty => <Group key={ty} type={ty} />)}
    <button className="btn block" onClick={closeSheet}>{t('done')}</button></Sheet>;
}
