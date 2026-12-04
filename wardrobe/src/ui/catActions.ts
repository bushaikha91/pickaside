import { useData, useUI, ui, toast, ask } from '../store';
import { addCategory, checkCategoryName, deleteCategory, renameCategory } from '../core/reducers';
import { categoryTotals } from '../core/selectors';
import { tr } from './i18n';

const complain = (r: 'empty' | 'duplicate') => toast(tr(r === 'empty' ? 'catEmpty' : 'catDup'));
/** يضيف تصنيفاً ويرجع معرّفه، أو null (مع رسالة) لو الاسم فارغ/مكرر */
export function createCategory(name: string): string | null {
  const r = checkCategoryName(useData.getState().s, name); if (r !== 'ok') { complain(r); return null; }
  useData.getState().set(s => addCategory(s, name)); toast(tr('catAdded'));
  return useData.getState().s.categories.at(-1)?.id ?? null;
}
export function renameCat(id: string, name: string): boolean {
  const r = checkCategoryName(useData.getState().s, name, id); if (r !== 'ok') { complain(r); return false; }
  useData.getState().set(s => renameCategory(s, id, name)); return true;
}
export async function removeCategory(id: string) {
  const s = useData.getState().s, c = s.categories.find(x => x.id === id); if (!c) return;
  const n = categoryTotals(s, id).kinds, title = tr('delCatQ', { name: c.name }) + (n ? '\n' + tr('delCatKeep', { n }) : '');
  if (!(await ask({ title, confirm: tr('del'), danger: true }))) return;
  useData.getState().set(st => deleteCategory(st, id));
  const u = useUI.getState(); // لو كان التصنيف المحذوف هو الفلتر الحالي نرجع للكل
  ui({ ...(u.closetCat === id ? { closetCat: 'all' as const } : {}), ...(u.studioCat === id ? { studioCat: 'all' } : {}) });
  toast(tr('catDeleted'));
}
