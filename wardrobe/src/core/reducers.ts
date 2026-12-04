/** تحويلات نقية على الحالة: (state, ...args) => state. لا I/O ولا DOM. */
import type { AppState, Gender, Avatar, CategoryDef, Item, ItemSet, Look, Trip, Wear } from './types';
import { MAX_CATEGORY_NAME, MIN_SET_PIECES } from './constants';
import { uid } from './ids';
import { todayISO } from './dates';
import { syncPieces } from './pieces';
import { defaultKinds, guessKind } from './kinds';
import { appendEvent, recordWear, voidWear } from './events';

const upsert = <T extends { id: string }>(list: T[], x: T) => list.some(i => i.id === x.id) ? list.map(i => i.id === x.id ? x : i) : [...list, x];

export const upsertItem = (s: AppState, it: Item): AppState => {
  const isNew = !s.items.some(i => i.id === it.id);
  const n = syncPieces({ ...s, items: upsert(s.items, it) });
  return isNew ? appendEvent(n, { type: 'ITEM_CREATED', itemId: it.id, key: `created:${it.id}` }) : n;
};
export const deleteItem = (s: AppState, id: string): AppState => syncPieces({
  ...s,
  items: s.items.filter(i => i.id !== id),
  sets: s.sets.map(x => ({ ...x, itemIds: x.itemIds.filter(i => i !== id) })),
  looks: s.looks.map(l => ({ ...l, itemIds: l.itemIds.filter(x => x !== id) })),
  wears: s.wears.map(w => ({ ...w, itemIds: w.itemIds.filter(x => x !== id) }))
});
export const addLook = (s: AppState, name: string, itemIds: string[]): AppState => ({ ...s, looks: [...s.looks, { id: uid(), name, itemIds }] });
export const addWear = (s: AppState, w: Wear): AppState => recordWear({ ...s, wears: [...s.wears, w] }, w);
/** حذف سجل لبس يبقي أحداثه في السجل ويضيف حدثاً معوّضاً (WEAR_VOIDED). */
export const deleteWear = (s: AppState, id: string): AppState => { const w = s.wears.find(x => x.id === id); const n = { ...s, wears: s.wears.filter(x => x.id !== id) }; return w ? voidWear(n, w) : n; };
/** اختيار الجنس يضبط الشكل الافتراضي (الشعر) إن لم يكن المستخدم غيّره بعد. */
export const setGender = (s: AppState, g: Gender): AppState => ({ ...s, avatar: { ...s.avatar, gender: g, ...(s.avatar.gender === '' ? { hair: g === 'female' ? 'long' as const : s.avatar.hair } : {}) } });
export const setAvatar = (s: AppState, a: Partial<Avatar>): AppState => ({ ...s, avatar: { ...s.avatar, ...a } });
export const upsertTrip = (s: AppState, t: Trip): AppState => ({ ...s, trips: upsert(s.trips, t) });
export const deleteTrip = (s: AppState, id: string): AppState => ({ ...s, trips: s.trips.filter(t => t.id !== id) });
export const tripAddLook = (s: AppState, tripId: string, lookId: string): AppState => ({ ...s, trips: s.trips.map(t => t.id === tripId ? { ...t, lookIds: [...t.lookIds, lookId] } : t) });
export const tripRemoveLookAt = (s: AppState, tripId: string, ix: number): AppState => ({ ...s, trips: s.trips.map(t => t.id === tripId ? { ...t, lookIds: t.lookIds.filter((_, i) => i !== ix) } : t) });
export const setPacked = (s: AppState, key: string, v: boolean): AppState => ({ ...s, packed: { ...s.packed, [key]: v } });
export const newTrip = (): Trip => ({ id: uid(), name: '', start: todayISO(), end: todayISO(), lookIds: [] });
export const lookById = (s: AppState, id: string): Look | undefined => s.looks.find(l => l.id === id);

/* ---- الأطقم (sets) ---- */
export type SetCheck = 'ok' | 'noName' | 'tooFew';
export const checkSet = (x: Pick<ItemSet, 'name' | 'itemIds'>): SetCheck => !x.name.trim() ? 'noName' : new Set(x.itemIds).size < MIN_SET_PIECES ? 'tooFew' : 'ok';
export const newSet = (): ItemSet => ({ id: uid(), name: '', itemIds: [], cat: '', notes: '' });
export const upsertSet = (s: AppState, x: ItemSet): AppState => checkSet(x) !== 'ok' ? s : { ...s, sets: upsert(s.sets, { ...x, name: x.name.trim(), itemIds: [...new Set(x.itemIds)] }) };
/** حذف الطقم لا يحذف قطعه */
export const deleteSet = (s: AppState, id: string): AppState => ({ ...s, sets: s.sets.filter(x => x.id !== id) });

/* ---- التصنيفات: المستخدم يضيف ويعدّل ويحذف ويرتّب بحرية ---- */
const norm = (x: string) => x.trim().toLocaleLowerCase();
const clash = (cats: CategoryDef[], name: string, exceptId?: string) => cats.some(c => c.id !== exceptId && (norm(c.name) === norm(name) || (!!c.nameEn && norm(c.nameEn) === norm(name))));
export type CategoryCheck = 'ok' | 'empty' | 'duplicate';
export const checkCategoryName = (s: AppState, name: string, exceptId?: string): CategoryCheck =>
  !name.trim() ? 'empty' : clash(s.categories, name, exceptId) ? 'duplicate' : 'ok';
export const addCategory = (s: AppState, name: string): AppState =>
  checkCategoryName(s, name) !== 'ok' ? s : { ...s, categories: [...s.categories, { id: uid(), name: name.trim().slice(0, MAX_CATEGORY_NAME) }] };
/** تعديل الاسم يلغي الاسم الإنجليزي المدمج ليظهر اسم المستخدم في اللغتين */
export const renameCategory = (s: AppState, id: string, name: string): AppState =>
  checkCategoryName(s, name, id) !== 'ok' ? s : { ...s, categories: s.categories.map(c => c.id === id ? { id, name: name.trim().slice(0, MAX_CATEGORY_NAME) } : c) };
/** الحذف لا يمس القطع: تصير «بدون تصنيف» */
export const deleteCategory = (s: AppState, id: string): AppState => ({
  ...s, categories: s.categories.filter(c => c.id !== id), items: s.items.map(i => i.cat === id ? { ...i, cat: '' } : i)
});
export const moveCategory = (s: AppState, id: string, dir: -1 | 1): AppState => {
  const a = [...s.categories], i = a.findIndex(c => c.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= a.length) return s;
  [a[i], a[j]] = [a[j], a[i]]; return { ...s, categories: a };
};
export const lastCategoryId = (s: AppState) => s.categories[s.categories.length - 1]?.id ?? '';

/** بيانات تجريبية: قطع + أطقم */
export function withDemo(s: AppState): AppState {
  const items = demoItems(), f = (n: string) => items.find(i => i.name === n)!.id;
  const sets: ItemSet[] = [
    { id: uid(), name: 'طقم كرة القدم', cat: 'football', notes: '', itemIds: [f('قميص المنتخب'), f('شورت رياضي'), f('جزمة رياضية')] },
    { id: uid(), name: 'طقم الشتاء', cat: 'winter', notes: '', itemIds: [f('جاكيت جلد بني'), f('جينز كحلي'), f('حذاء جلد')] }
  ];
  return syncPieces({ ...s, items: [...s.items, ...items], sets: [...s.sets, ...sets] });
}
export function demoItems(): Item[] {
  const mk = (name: string, type: Item['type'], cat: Item['cat'], color: string, x: Partial<Item> = {}): Item =>
    ({ id: uid(), name, type, cat, color, brand: '', size: '', kind: '', price: null, link: '', notes: '', qty: 1, images: [], added: todayISO(), ...x });
  const kinds = defaultKinds(); const raw = [
    mk('جاكيت جلد بني', 'outer', 'winter', '#5b4636', { brand: 'Zara', price: 450 }), mk('معطف كاميل', 'outer', 'winter', '#b89f7d'),
    mk('كندورة شتوية', 'top', 'winter', '#6b5a4a'), mk('كندورة صيفية', 'top', 'summer', '#ffffff'), mk('قميص أبيض', 'top', 'formal', '#ffffff'), mk('قميص كتان بيج', 'top', 'summer', '#d8c8ad'), mk('تيشيرت أسود', 'top', 'casual', '#2f2a26', { qty: 3 }),
    mk('فانيلة بيضاء', 'base', 'underwear', '#f4efe6', { qty: 5 }), mk('فانيلة رمادية', 'base', 'casual', '#9aa6b2'),
    mk('جينز كحلي', 'bottom', 'casual', '#1f2f4a'), mk('تشينو بيج', 'bottom', 'casual', '#d8c8ad'), mk('شورت رياضي', 'bottom', 'sport', '#2f2a26'),
    mk('جزمة رياضية', 'shoes', 'sport', '#ffffff'), mk('حذاء جلد', 'shoes', 'formal', '#5b4636'),
    mk('قميص المنتخب', 'top', 'football', '#a85d4f'), mk('سروال داخلي', 'under', 'underwear', '#2f2a26', { qty: 8 })
  ];
  return raw.map(i => ({ ...i, kind: guessKind(kinds, i.type, i.name) }));
}
