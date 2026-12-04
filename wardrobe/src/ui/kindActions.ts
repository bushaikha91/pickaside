import { useData, toast, ask } from '../store';
import { addKind, checkKindName, deleteKind, kindCount, renameKind } from '../core/kinds';
import type { ItemType } from '../core/types';
import { tr } from './i18n';

const complain = (r: 'empty' | 'duplicate') => toast(tr(r === 'empty' ? 'catEmpty' : 'kindDup'));
/** يضيف نوعاً ويرجع معرّفه، أو null (مع رسالة) لو الاسم فارغ/مكرر في نفس الخانة */
export function createKind(name: string, type: ItemType): string | null {
  const r = checkKindName(useData.getState().s, name, type); if (r !== 'ok') { complain(r); return null; }
  useData.getState().set(s => addKind(s, name, type)); toast(tr('kindAdded'));
  return useData.getState().s.kinds.at(-1)?.id ?? null;
}
export function renameKindUi(id: string, name: string): boolean {
  const s = useData.getState().s, k = s.kinds.find(x => x.id === id); if (!k) return false;
  const r = checkKindName(s, name, k.type, id); if (r !== 'ok') { complain(r); return false; }
  useData.getState().set(st => renameKind(st, id, name)); return true;
}
export async function removeKind(id: string) {
  const s = useData.getState().s, k = s.kinds.find(x => x.id === id); if (!k) return;
  const n = kindCount(s, id), title = tr('delKindQ', { name: k.name }) + (n ? '\n' + tr('delKindKeep', { n }) : '');
  if (!(await ask({ title, confirm: tr('del'), danger: true }))) return;
  useData.getState().set(st => deleteKind(st, id)); toast(tr('kindDeleted'));
}
