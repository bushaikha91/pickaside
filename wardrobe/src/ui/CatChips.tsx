import { openSheet } from '../store';
import { Icon, useS } from './common';
import { hasUncategorized, totalPieces } from '../core/selectors';
import { useT } from './i18n';

/** شرائح التصنيفات (ديناميكية) + زر تعديل التصنيفات. value: 'all' | معرّف | '' (بدون تصنيف) */
export function CatChips({ value, onChange, counts }: { value: string; onChange: (c: string) => void; counts?: boolean }) {
  const { t, cat } = useT(); const s = useS();
  const items: [string, string][] = [['all', t('all')], ...s.categories.map(c => [c.id, cat(c.id)] as [string, string]), ...(hasUncategorized(s) ? [['', t('uncat')] as [string, string]] : [])];
  const active = items.some(([id]) => id === value) ? value : 'all';
  return <div className="chips" role="group" aria-label={t('category')}>
    {items.map(([id, label]) => <button key={id || '__none'} aria-pressed={active === id} className={'chip ' + (active === id ? 'on' : '')} onClick={() => onChange(id)}>{label}{counts && <b>{totalPieces(s, id === 'all' ? undefined : id)}</b>}</button>)}
    <button className="chip chip-edit" aria-label={t('manageCats')} onClick={() => openSheet({ k: 'cats' })}><Icon n="edit" />{t('manageCats')}</button></div>;
}
