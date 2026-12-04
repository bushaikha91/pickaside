/** المشاركة: نقية. تبني حمولة قابلة للإرسال، وتستورد حمولة مستلمة داخل الخزانة. */
import type { AppState, Item, ItemType, Look, Wear } from './types';
import { itemMap, setPieces } from './selectors';
import { uid } from './ids';
import { syncPieces } from './pieces';
import { guessKind } from './kinds';
import { todayISO } from './dates';

export type ShareKind = 'item' | 'set' | 'look' | 'wear';
/** path = مفتاح الصورة داخل المشاركة (يحدده المرسل عند الرفع) */
export interface SharedImage { label?: string; source?: string; path?: string }
export interface SharedItem { name: string; type: ItemType; category: string; color: string; brand: string; size?: string; kind?: string; price: number | null; link: string; notes: string; qty: number; images: SharedImage[] }
export interface SharePayload { kind: ShareKind; title: string; note: string; items: SharedItem[]; date?: string; photoPath?: string }

const toShared = (s: AppState, i: Item, keyOf: (imgId: string) => string): SharedItem => ({
  name: i.name, type: i.type, category: s.categories.find(c => c.id === i.cat)?.name ?? '', color: i.color, brand: i.brand, size: i.size, kind: s.kinds.find(k => k.id === i.kind)?.name ?? '', price: i.price, link: i.link, notes: i.notes, qty: i.qty,
  images: i.images.map(im => ({ label: im.label, source: im.source, path: keyOf(im.id) }))
});
export interface Built { payload: SharePayload; /** صور محلية مطلوب رفعها: key → imageId محلي */ uploads: { key: string; imageId: string }[] }

function build(s: AppState, kind: ShareKind, title: string, note: string, items: Item[], extra: Partial<SharePayload> = {}, photoImageId?: string): Built {
  const uploads: Built['uploads'] = []; const keys = new Map<string, string>();
  const keyOf = (id: string) => { let k = keys.get(id); if (!k) { k = 'i' + keys.size; keys.set(id, k); uploads.push({ key: k, imageId: id }); } return k; };
  const shared = items.map(i => toShared(s, i, keyOf));
  const payload: SharePayload = { kind, title, note, items: shared, ...extra };
  if (photoImageId) payload.photoPath = keyOf(photoImageId);
  return { payload, uploads };
}
export const buildItemShare = (s: AppState, itemId: string, note = ''): Built | null => { const i = s.items.find(x => x.id === itemId); return i ? build(s, 'item', i.name, note, [i]) : null; };
export const buildSetShare = (s: AppState, setId: string, note = ''): Built | null => { const x = s.sets.find(y => y.id === setId); return x ? build(s, 'set', x.name, note, setPieces(s, x)) : null; };
export const buildLookShare = (s: AppState, itemIds: string[], title: string, note = ''): Built | null => {
  const m = itemMap(s); const items = itemIds.map(id => m.get(id)).filter((i): i is Item => !!i); return items.length ? build(s, 'look', title, note, items) : null;
};
export const buildWearShare = (s: AppState, w: Wear, note = ''): Built | null => {
  const m = itemMap(s); const items = w.itemIds.map(id => m.get(id)).filter((i): i is Item => !!i);
  return items.length || w.photoId ? build(s, 'wear', w.note || '', note, items, { date: w.date }, w.photoId) : null;
};

/** استيراد حمولة مستلمة: يُنشئ القطع (والطقم/اللوك) في خزانة المستلم.
 *  imageIdFor: يحوّل مفتاح الصورة (path) إلى معرّف صورة محلي بعد تنزيلها. التصنيف يُطابَق بالاسم (أو يبقى بدون تصنيف). */
const kindByName = (s: AppState, type: ItemType, name?: string): string => { const n = (name ?? '').trim().toLowerCase(); return n ? s.kinds.find(k => k.type === type && (k.name.toLowerCase() === n || k.nameEn?.toLowerCase() === n))?.id ?? '' : ''; };
export function importShared(s: AppState, p: SharePayload, imageIdFor: (path: string) => string | undefined): { state: AppState; itemIds: string[] } {
  const catByName = new Map(s.categories.map(c => [c.name.trim().toLowerCase(), c.id]));
  const created: Item[] = p.items.map(x => ({
    id: uid(), name: x.name, type: x.type, cat: catByName.get(x.category.trim().toLowerCase()) ?? '', color: x.color, brand: x.brand, size: typeof x.size === 'string' ? x.size.slice(0, 20) : '', kind: kindByName(s, x.type, x.kind) || guessKind(s.kinds, x.type, x.name), price: x.price, link: x.link, notes: x.notes, qty: x.qty || 1,
    images: x.images.flatMap(im => { const id = im.path ? imageIdFor(im.path) : undefined; return id ? [{ id, ...(im.label ? { label: im.label } : {}), ...(im.source ? { source: im.source } : {}) }] : []; }), added: todayISO()
  }));
  const ids = created.map(i => i.id); let st: AppState = syncPieces({ ...s, items: [...s.items, ...created] });
  if (p.kind === 'set' && ids.length >= 2) st = { ...st, sets: [...st.sets, { id: uid(), name: p.title, itemIds: ids, cat: '', notes: '' }] };
  if (p.kind === 'look' && ids.length) st = { ...st, looks: [...st.looks, { id: uid(), name: p.title, itemIds: ids } as Look] };
  return { state: st, itemIds: ids };
}
